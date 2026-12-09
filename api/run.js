// Vercel Serverless Function: /api/run
// Wraps user Java code with question headerCode/footerCode and executes via Wandbox public Java compiler API

function findMainMethod(src) {
  const regex = /\bpublic\s+static\s+void\s+main\s*\(\s*String\s*(?:\[\s*\]\s*\w+|\w+\s*\[\s*\])\s*\)/g;
  const match = regex.exec(src);
  if (!match) return null;
  const start = match.index;
  let i = src.indexOf('{', start + match[0].length);
  if (i === -1) return null;
  let depth = 0;
  let inString = false, inChar = false, inLineComment = false, inBlockComment = false;
  let bodyStart = i + 1;
  for (; i < src.length; i++) {
    const ch = src[i];
    const next = src[i + 1];
    if (inLineComment) { if (ch === '\n') inLineComment = false; continue; }
    if (inBlockComment) { if (ch === '*' && next === '/') { inBlockComment = false; i++; } continue; }
    if (inString) { if (ch === '\\') { i++; continue; } if (ch === '"') inString = false; continue; }
    if (inChar) { if (ch === '\\') { i++; continue; } if (ch === "'") inChar = false; continue; }
    if (ch === '/' && next === '/') { inLineComment = true; i++; continue; }
    if (ch === '/' && next === '*') { inBlockComment = true; i++; continue; }
    if (ch === '"') { inString = true; continue; }
    if (ch === "'") { inChar = true; continue; }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return { start, end: i + 1, body: src.substring(bodyStart, i) };
    }
  }
  return null;
}

function buildFullJavaCode(code, header = '', footer = '') {
  const mainInfo = findMainMethod(code);
  let isStudentRealMain = false;
  if (mainInfo) {
    const bodyClean = mainInfo.body
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*/g, '')
      .replace(/Scanner\s+\w+\s*=\s*new\s+Scanner\([^)]*\)\s*;?/g, '')
      .trim();
    if (bodyClean.length > 0 && (!footer || /System\s*\.\s*out\s*\./.test(bodyClean))) {
      isStudentRealMain = true;
    }
  }
  if (isStudentRealMain) {
    return code.includes('class Main') ? code : `import java.util.*;\n\n${code}`;
  }

  let processedCode = code;
  if (!isStudentRealMain && footer && mainInfo) {
    processedCode = code.substring(0, mainInfo.start) + code.substring(mainInfo.end);
  }
  const isInnerClass = /class\s+Main\s*\{/.test(header);
  if (isInnerClass) {
    processedCode = processedCode.replace(/^(\s*)class\s+([A-Za-z_]\w*)/gm, (m, indent, cls) =>
      cls === 'Main' ? m : `${indent}static class ${cls}`
    );
  }
  let effectiveHeader = header;
  const codeNoComments = processedCode.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '');
  const userClasses = [...codeNoComments.matchAll(/\bclass\s+([A-Za-z_]\w*)/g)].map(m => m[1]);
  for (const cls of userClasses) {
    if (cls !== 'Main') {
      const classRegex = new RegExp(`class\\s+${cls}\\s*\\{[\\s\\S]*?\\n\\}`, 'g');
      effectiveHeader = effectiveHeader.replace(classRegex, '');
    }
  }
  let finalFooter = footer;
  if (isInnerClass && /public\s+class\s+Main\s*\{/.test(finalFooter)) {
    finalFooter = finalFooter.replace(/public\s+class\s+Main\s*\{/, '');
  } else if (!isInnerClass && /public\s+static\s+void\s+main/.test(finalFooter) && !/class\s+Main\b/.test(finalFooter)) {
    finalFooter = `public class Main {\n${finalFooter}`;
  }
  // Wandbox uses prog.java; non-public Main or public class Main works if we remove 'public' on class Main
  const combined = `${effectiveHeader}\n${processedCode}\n${finalFooter}`;
  return combined.replace(/\bpublic\s+class\s+Main\b/g, 'class Main');
}

function normalizeOutput(str) {
  if (!str) return '';
  return str.replace(/\r\n/g, '\n').split('\n').map(l => l.trimEnd()).join('\n').trim();
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { code, userCode, testCases = [], headerCode = '', footerCode = '' } = req.body || {};
  const finalUserCode = code || userCode;
  if (!finalUserCode) {
    return res.status(400).json({ error: 'No code provided' });
  }

  const fullCode = buildFullJavaCode(finalUserCode, headerCode, footerCode);
  const casesToRun = testCases.length > 0 ? testCases : [{ input: '', output: '' }];

  const results = [];
  for (let idx = 0; idx < casesToRun.length; idx++) {
    const tc = casesToRun[idx];
    const startMs = Date.now();
    try {
      const wbRes = await fetch('https://wandbox.org/api/compile.json', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          compiler: 'openjdk-head',
          code: fullCode,
          stdin: tc.input || ''
        })
      });
      const wbData = await wbRes.json();
      const elapsed = Date.now() - startMs;

      if (wbData.compiler_error) {
        return res.json({
          success: false,
          isCompileError: true,
          compileError: wbData.compiler_error,
          results: []
        });
      }

      const actualOutput = wbData.program_output || '';
      const stderr = wbData.program_error || '';
      const passed = wbData.status === '0' && normalizeOutput(actualOutput) === normalizeOutput(tc.output);

      results.push({
        id: idx + 1,
        input: tc.input,
        expectedOutput: tc.output,
        actualOutput,
        stderr,
        passed,
        executionTimeMs: elapsed,
        error: wbData.status !== '0' ? (stderr || `Exited with code ${wbData.status}`) : null
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: 'Cloud Java runner failed: ' + err.message
      });
    }
  }

  return res.json({
    success: results.every(r => r.passed),
    isCompileError: false,
    results
  });
}
