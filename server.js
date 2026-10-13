import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { exec, spawn } from 'child_process';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const questionsPath = path.join(__dirname, 'src', 'data', 'questions.json');
let questions = [];

try {
  const data = fs.readFileSync(questionsPath, 'utf-8');
  questions = JSON.parse(data);
  console.log(`Loaded ${questions.length} questions.`);
} catch (err) {
  console.error("Error reading questions.json:", err);
}

// Temporary directory for compiling Java code
const TEMP_DIR = path.join(__dirname, 'temp_runs');
if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}

// API Routes
app.post('/api/sync-user-code', (req, res) => {
  try {
    const { drafts, submissions } = req.body;
    const syncData = { drafts, submissions, timestamp: new Date().toISOString() };
    fs.writeFileSync(path.join(__dirname, 'user_synced_code.json'), JSON.stringify(syncData, null, 2), 'utf-8');
    console.log("Successfully synced user browser code drafts & submissions!");
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/questions', (req, res) => {
  res.json(questions);
});

app.get('/api/questions/:id', (req, res) => {
  const qid = parseInt(req.params.id);
  const question = questions.find(q => q.id === qid);
  if (!question) {
    return res.status(404).json({ error: 'Question not found' });
  }
  res.json(question);
});

// Clean output string for accurate comparison
function normalizeOutput(str) {
  if (!str) return '';
  return str.replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, '').trim();
}

// Execute Java Test Suite
app.post('/api/run', async (req, res) => {
  const questionId = req.body.questionId;
  const versionId = req.body.versionId;
  const code = req.body.code || req.body.userCode;
  const mode = req.body.mode || 'leetcode';
  const testcases = req.body.testcases || req.body.testCases || [];
  const question = questions.find(q => String(q.id) === String(questionId));

  let activeVersion = null;
  if (question && question.versions && question.versions.length > 0) {
    if (versionId) {
      activeVersion = question.versions.find(v => v.id === versionId) || question.versions[0];
    } else {
      activeVersion = question.versions[0];
    }
  }

  if (!code || !code.trim()) {
    return res.status(400).json({ error: 'No code provided' });
  }

  // Construct full executable Java file content
  let fullCode = code;
  if (mode === 'leetcode' && question) {
    if (/solve\s*\(\s*(?:java\.util\.)?Scanner/.test(code)) {
      // Student wrote solve(Scanner sc)!
      if (code.includes('class Solution')) {
        fullCode = `import java.util.*;\n\npublic class Main {\n${code}\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        Solution.solve(sc);\n    }\n}`;
      } else {
        fullCode = `import java.util.*;\n\npublic class Main {\n${code}\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        solve(sc);\n    }\n}`;
      }
    } else if (/public\s+static\s+void\s+main/.test(code)) {
      // Student wrote main method!
      fullCode = code.includes('class Main') ? code : `import java.util.*;\n\n${code}`;
    } else {
      const header = activeVersion ? (activeVersion.headerCode || '') : (question.headerCode || '');
      const footer = activeVersion ? (activeVersion.footerCode || '') : (question.footerCode || '');
      const isInnerClass = /class\s+Main\s*\{/.test(header);

      let processedCode = code;
      if (isInnerClass) {
        processedCode = code.replace(/^(\s*)class\s+([A-Za-z_]\w*)/gm, (match, indent, className) => {
          if (className === 'Main') return match;
          return `${indent}static class ${className}`;
        });
      }

      let effectiveHeader = header;
      const userClasses = [...processedCode.matchAll(/class\s+([A-Za-z_]\w*)/g)].map(m => m[1]);
      for (const cls of userClasses) {
        if (cls !== 'Main') {
          const classRegex = new RegExp(`class\\s+${cls}\\s*\\{[\\s\\S]*?\\n\\}`, 'g');
          effectiveHeader = effectiveHeader.replace(classRegex, '');
        }
      }

      // If user code defines class Main without main method, and footer provides main method
      if (/class\s+Main\b/.test(code) && !/public\s+static\s+void\s+main/.test(code) && footer) {
        let footerBody = footer.trim();
        if (/public\s+class\s+Main\s*\{/.test(footerBody)) {
          footerBody = footerBody.replace(/public\s+class\s+Main\s*\{/, '').trim();
        }
        if (footerBody.endsWith('}')) {
          footerBody = footerBody.substring(0, footerBody.lastIndexOf('}')).trim();
        }
        const lastBrace = processedCode.lastIndexOf('}');
        if (lastBrace !== -1) {
          fullCode = `${effectiveHeader}\n${processedCode.substring(0, lastBrace)}\n${footerBody}\n}\n`;
        } else {
          fullCode = `${effectiveHeader}\n${processedCode}\n${footer}`;
        }
      } else {
        fullCode = `${effectiveHeader}\n${processedCode}\n${footer}`;
      }
    }
  }

  const runId = crypto.randomBytes(8).toString('hex');
  const runFolder = path.join(TEMP_DIR, runId);
  fs.mkdirSync(runFolder, { recursive: true });

  const javaFilePath = path.join(runFolder, 'Main.java');

  try {
    fs.writeFileSync(javaFilePath, fullCode, 'utf-8');
  } catch (err) {
    return res.status(500).json({ error: 'Failed to create execution file' });
  }

  // Step 1: Compile with javac (UTF-8 encoding)
  exec(`javac -encoding UTF-8 "${javaFilePath}"`, { cwd: runFolder, timeout: 10000 }, async (compileErr, stdout, stderr) => {
    if (compileErr || stderr) {
      // Clean up directory
      fs.rmSync(runFolder, { recursive: true, force: true });
      return res.json({
        success: false,
        isCompileError: true,
        compileError: stderr || stdout || compileErr.message,
        error: stderr || stdout || compileErr.message,
        results: [],
        testResults: []
      });
    }

    // Step 2: Run against test cases
    const testsToRun = testcases && testcases.length > 0 ? testcases : (activeVersion ? (activeVersion.testCases || []) : (question ? (question.testCases || question.samples || []) : []));
    const results = [];
    let overallPassed = true;

    for (let i = 0; i < testsToRun.length; i++) {
      const tc = testsToRun[i];
      const startMs = Date.now();

      try {
        const runResult = await runJavaSingleTest(runFolder, tc.input || '');
        const executionTimeMs = Date.now() - startMs;
        
        const actual = normalizeOutput(runResult.stdout);
        const expected = normalizeOutput(tc.output);
        const passed = (actual === expected) && !runResult.error;

        if (!passed) overallPassed = false;

        results.push({
          id: tc.id || (i + 1),
          input: tc.input,
          expectedOutput: tc.output,
          actualOutput: runResult.stdout,
          stderr: runResult.stderr,
          passed,
          isHidden: tc.isHidden || false,
          executionTimeMs,
          error: runResult.error
        });
      } catch (err) {
        overallPassed = false;
        results.push({
          id: tc.id || (i + 1),
          input: tc.input,
          expectedOutput: tc.output,
          actualOutput: '',
          stderr: err.message,
          passed: false,
          isHidden: tc.isHidden || false,
          executionTimeMs: 0,
          error: 'Execution failed: ' + err.message
        });
      }
    }

    // Clean up temporary folder
    fs.rmSync(runFolder, { recursive: true, force: true });

    res.json({
      success: overallPassed,
      isCompileError: false,
      compileError: null,
      testResults: results
    });
  });
});

// Helper function to run Java single testcase
function runJavaSingleTest(cwd, stdinInput) {
  return new Promise((resolve) => {
    const child = spawn('java', ['-Dfile.encoding=UTF-8', '-Dsun.stdout.encoding=UTF-8', '-Dsun.stderr.encoding=UTF-8', '-cp', cwd, 'Main'], { cwd });
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');

    let stdout = '';
    let stderr = '';
    let isTimedOut = false;

    const timer = setTimeout(() => {
      isTimedOut = true;
      child.kill('SIGKILL');
    }, 4500); // 4.5 sec timeout per testcase

    if (stdinInput) {
      child.stdin.write(stdinInput);
      child.stdin.write('\n');
    }
    child.stdin.end();

    child.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    child.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      if (isTimedOut) {
        resolve({ stdout: '', stderr: 'Time Limit Exceeded (4.5 seconds)', error: 'TLE' });
      } else {
        resolve({ stdout, stderr, error: code !== 0 ? `Process exited with code ${code}` : null });
      }
    });

    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({ stdout: '', stderr: err.message, error: err.message });
    });
  });
}

app.listen(PORT, () => {
  console.log(`Java Execution Server running on http://localhost:${PORT}`);
});
