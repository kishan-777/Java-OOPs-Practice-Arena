import React, { useState, useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import { 
  Play, 
  Send, 
  RotateCcw, 
  CheckCircle2, 
  XCircle, 
  Code2, 
  FileText, 
  Eye, 
  ChevronLeft, 
  ChevronRight, 
  Award,
  Terminal,
  Zap,
  X,
  AlertTriangle,
  Sparkles,
  History,
  Check,
  Copy,
  StickyNote,
  Save,
  Filter,
  Tag,
  CheckSquare,
  Bookmark,
  BookmarkCheck,
  RefreshCw,
  ExternalLink
} from 'lucide-react';

import mcqsData from './data/mcqs.json';
import questionsData from './data/questions.json';
import LoginScreen from './LoginScreen';

export const IMPORTANT_QUESTION_IDS = new Set();

const IS_LOCALHOST = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
const RUN_API_URL = IS_LOCALHOST ? 'http://localhost:3001/api/run' : '/api/run';
const SYNC_API_URL = IS_LOCALHOST ? 'http://localhost:3001/api/sync-user-code' : null;

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('java_ce2_user');
      return saved ? JSON.parse(saved) : null;
    } catch (e) { return null; }
  });

  const userPrefix = currentUser ? `java_ce2_${currentUser.email}_` : 'java_ce2_';

  const handleLogin = (userObj) => {
    localStorage.setItem('java_ce2_user', JSON.stringify(userObj));
    setCurrentUser(userObj);
    // Load this user's saved data
    const p = `java_ce2_${userObj.email}_`;
    try {
      const d = JSON.parse(localStorage.getItem(`${p}drafts`) || '{}');
      const s = JSON.parse(localStorage.getItem(`${p}submissions`) || '{}');
      const n = JSON.parse(localStorage.getItem(`${p}notes`) || '{}');
      const m = JSON.parse(localStorage.getItem(`${p}mcq_submitted`) || '{}');
      const r = JSON.parse(localStorage.getItem(`${p}mcq_reviewed`) || '[]');
      const sv = JSON.parse(localStorage.getItem(`${p}solved`) || '[]');
      setDraftsMap(d);
      setSubmissionsMap(s);
      setNotesMap(n);
      setSubmittedMcqs(m);
      setReviewedMcqs(new Set(r));
      setSolvedQuestions(new Set(sv));
    } catch (e) {}
  };

  const handleLogout = () => {
    localStorage.removeItem('java_ce2_user');
    setCurrentUser(null);
  };

  // Persisted Active Section ('coding' or 'mcq')
  const [activeSection, setActiveSection] = useState(() => {
    try {
      return localStorage.getItem('java_ce2_active_section') || 'coding';
    } catch (e) { return 'coding'; }
  });

  const [questions, setQuestions] = useState(questionsData);

  // Persisted Coding Question Index
  const [currentQIndex, setCurrentQIndex] = useState(() => {
    try {
      const saved = localStorage.getItem('java_ce2_current_q_index');
      return saved !== null ? Number(saved) : 0;
    } catch (e) { return 0; }
  });

  // Persisted Left Panel Active Tab ('problem', 'driver', 'submissions', 'notes')
  const [activeTab, setActiveTab] = useState(() => {
    try {
      return localStorage.getItem('java_ce2_active_tab') || 'problem';
    } catch (e) { return 'problem'; }
  });

  const [selectedTopic, setSelectedTopic] = useState('ALL');
  const [mode, setMode] = useState('leetcode');
  const [activeVersionId, setActiveVersionId] = useState(null);
  const [code, setCode] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [testResults, setTestResults] = useState(null);
  const [selectedTestCaseIdx, setSelectedTestCaseIdx] = useState(0);
  const [submissionModal, setSubmissionModal] = useState(null); // null or result obj
  
  // MCQ Exam State with Persistence
  const [currentMcqIndex, setCurrentMcqIndex] = useState(() => {
    try {
      const saved = localStorage.getItem('java_ce2_current_mcq_index');
      return saved !== null ? Number(saved) : 0;
    } catch (e) { return 0; }
  });

  const [selectedMcqTopic, setSelectedMcqTopic] = useState('ALL');
  const [selectedMcqOption, setSelectedMcqOption] = useState(null);
  
  const [unsubmittedSelections, setUnsubmittedSelections] = useState(() => {
    try {
      const saved = localStorage.getItem('java_ce2_mcq_unsubmitted');
      return saved ? JSON.parse(saved) : {};
    } catch (e) { return {}; }
  });

  const [submittedMcqs, setSubmittedMcqs] = useState(() => {
    try {
      const saved = localStorage.getItem('java_ce2_mcq_submitted');
      return saved ? JSON.parse(saved) : {};
    } catch (e) { return {}; }
  });

  const [reviewedMcqs, setReviewedMcqs] = useState(() => {
    try {
      const saved = localStorage.getItem('java_ce2_mcq_reviewed');
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch (e) { return new Set(); }
  });

  // Drafts Map per question ID
  const [draftsMap, setDraftsMap] = useState(() => {
    try {
      const saved = localStorage.getItem('java_ce2_drafts');
      return saved ? JSON.parse(saved) : {};
    } catch (e) { return {}; }
  });

  // Notes
  const [notesMap, setNotesMap] = useState(() => {
    try {
      const savedNotes = localStorage.getItem('java_ce2_notes');
      return savedNotes ? JSON.parse(savedNotes) : {};
    } catch (e) { return {}; }
  });

  const [currentNote, setCurrentNote] = useState('');
  const [isNoteSaved, setIsNoteSaved] = useState(false);

  // Submissions Map per question ID
  const [submissionsMap, setSubmissionsMap] = useState(() => {
    try {
      const saved = localStorage.getItem('java_ce2_submissions');
      return saved ? JSON.parse(saved) : {};
    } catch (e) { return {}; }
  });

  // Solved Questions Set - Restores solved checkmarks for passed submissions
  const [solvedQuestions, setSolvedQuestions] = useState(() => {
    try {
      const savedSubs = localStorage.getItem('java_ce2_submissions');
      if (savedSubs) {
        const subsMap = JSON.parse(savedSubs);
        const passedIds = Object.keys(subsMap).filter(qId => {
          const list = subsMap[qId] || [];
          return list.some(s => s.success === true || s.allPassed === true);
        }).map(Number);
        return new Set(passedIds);
      }
    } catch (e) {}
    return new Set();
  });

  const isSyncInitialized = useRef(false);

  useEffect(() => {
    const loadProgress = SYNC_API_URL
      ? fetch(SYNC_API_URL).then(res => res.json()).catch(() => null)
      : Promise.resolve(null);

    Promise.all([
      Promise.resolve(questionsData),
      loadProgress
    ])
      .then(([data, serverProgress]) => {
        setQuestions(data);
        const validQIdx = Math.min(currentQIndex, Math.max(0, data.length - 1));
        setCurrentQIndex(validQIdx);

        let localDrafts = {};
        let localSubs = {};
        let localNotes = {};
        let localMcqs = {};
        try {
          localDrafts = JSON.parse(localStorage.getItem('java_ce2_drafts') || '{}');
          localSubs = JSON.parse(localStorage.getItem('java_ce2_submissions') || '{}');
          localNotes = JSON.parse(localStorage.getItem('java_ce2_notes') || '{}');
          localMcqs = JSON.parse(localStorage.getItem('java_ce2_mcq_submitted') || '{}');
        } catch (e) {}

        const serverDrafts = serverProgress?.drafts || {};
        const serverSubs = serverProgress?.submissions || {};
        const serverNotes = serverProgress?.notes || {};
        const serverMcqs = serverProgress?.mcqs || {};

        // Merge: server work is merged with local, preserving completed questions across devices
        const mergedDrafts = { ...serverDrafts, ...localDrafts };
        const mergedSubs = { ...serverSubs, ...localSubs };
        const mergedNotes = { ...serverNotes, ...localNotes };
        const mergedMcqs = { ...serverMcqs, ...localMcqs };

        setDraftsMap(mergedDrafts);
        setSubmissionsMap(mergedSubs);
        setNotesMap(mergedNotes);
        if (Object.keys(mergedMcqs).length > 0) {
          setSubmittedMcqs(mergedMcqs);
        }

        try {
          localStorage.setItem('java_ce2_drafts', JSON.stringify(mergedDrafts));
          localStorage.setItem('java_ce2_submissions', JSON.stringify(mergedSubs));
          localStorage.setItem('java_ce2_notes', JSON.stringify(mergedNotes));
          localStorage.setItem('java_ce2_mcq_submitted', JSON.stringify(mergedMcqs));
        } catch (e) {}

        // Restore solved checkmarks for questions with passed submissions
        const passedIds = [];
        data.forEach(q => {
          const list = mergedSubs[q.id] || [];
          if (list.some(s => s.success === true || s.allPassed === true)) {
            passedIds.push(Number(q.id));
          }
        });
        const restoredSet = new Set(passedIds);
        setSolvedQuestions(restoredSet);
        try {
          localStorage.setItem('java_ce2_solved', JSON.stringify(Array.from(restoredSet)));
        } catch (e) {}

        if (data.length > 0) {
          const q = data[validQIdx];
          const savedDraft = mergedDrafts[q.id];
          setCode(savedDraft !== undefined ? savedDraft : (q.leetcodeStarter || ''));
          setCurrentNote(mergedNotes[q.id] || '');
        }

        isSyncInitialized.current = true;
      })
      .catch(err => console.error('Error loading questions or user progress:', err));
  }, []);

  // Save session states to localStorage
  useEffect(() => {
    localStorage.setItem('java_ce2_active_section', activeSection);
  }, [activeSection]);

  useEffect(() => {
    localStorage.setItem('java_ce2_current_q_index', currentQIndex.toString());
  }, [currentQIndex]);

  useEffect(() => {
    localStorage.setItem('java_ce2_current_mcq_index', currentMcqIndex.toString());
  }, [currentMcqIndex]);

  useEffect(() => {
    localStorage.setItem('java_ce2_active_tab', activeTab);
  }, [activeTab]);

  useEffect(() => {
    if (!isSyncInitialized.current) return;
    localStorage.setItem('java_ce2_drafts', JSON.stringify(draftsMap));
    if (SYNC_API_URL) {
      try {
        fetch(SYNC_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            drafts: draftsMap,
            submissions: submissionsMap,
            notes: notesMap,
            mcqs: submittedMcqs
          })
        }).catch(() => {});
      } catch(e) {}
    }
  }, [draftsMap, submissionsMap, notesMap, submittedMcqs]);

  useEffect(() => {
    localStorage.setItem('java_ce2_mcq_submitted', JSON.stringify(submittedMcqs));
    if (SYNC_API_URL && Object.keys(submittedMcqs).length > 0) {
      try {
        fetch(SYNC_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mcqs: submittedMcqs
          })
        }).catch(() => {});
      } catch (e) {}
    }
  }, [submittedMcqs]);

  useEffect(() => {
    localStorage.setItem('java_ce2_mcq_reviewed', JSON.stringify(Array.from(reviewedMcqs)));
  }, [reviewedMcqs]);

  useEffect(() => {
    localStorage.setItem('java_ce2_notes', JSON.stringify(notesMap));
  }, [notesMap]);

  useEffect(() => {
    localStorage.setItem('java_ce2_submissions', JSON.stringify(submissionsMap));
  }, [submissionsMap]);

  useEffect(() => {
    localStorage.setItem('java_ce2_solved', JSON.stringify(Array.from(solvedQuestions)));
  }, [solvedQuestions]);

  const currentQuestion = questions[currentQIndex];
  const hasVersions = !!(currentQuestion?.versions && currentQuestion.versions.length > 0);
  const activeVersion = hasVersions
    ? (currentQuestion.versions.find(v => v.id === activeVersionId) || currentQuestion.versions[0])
    : null;

  useEffect(() => {
    if (currentQuestion) {
      const qId = currentQuestion.id;
      const draftKey = activeVersion ? `${qId}_${activeVersion.id}` : qId;
      const savedDraft = draftsMap[draftKey];
      if (savedDraft !== undefined) {
        setCode(savedDraft);
      } else if (activeVersion) {
        setCode(activeVersion.starter || '');
      } else {
        setCode(mode === 'leetcode' ? currentQuestion.leetcodeStarter : (currentQuestion.standardStarter || ''));
      }
      setCurrentNote(notesMap[qId] || '');
      setIsNoteSaved(false);
      setTestResults(null);
    }
  }, [currentQIndex, mode, currentQuestion, activeVersionId]);

  const topics = ['ALL', ...Array.from(new Set(questions.map(q => q.category)))];
  const filteredQuestions = selectedTopic === 'ALL'
    ? questions
    : selectedTopic === '⭐ Important (Exam POV)'
      ? questions.filter(q => IMPORTANT_QUESTION_IDS.has(Number(q.id)))
      : questions.filter(q => q.category === selectedTopic);

  const mcqTopics = ['ALL', ...Array.from(new Set(mcqsData.map(m => m.topic)))];
  const filteredMcqs = selectedMcqTopic === 'ALL' ? mcqsData : mcqsData.filter(m => m.topic === selectedMcqTopic);

  const currentMcq = filteredMcqs[currentMcqIndex] || mcqsData[0];
  const currentMcqSubmission = currentMcq ? submittedMcqs[currentMcq.id] : null;

  useEffect(() => {
    if (!currentMcq) return;
    const sub = submittedMcqs[currentMcq.id];
    if (sub) {
      setSelectedMcqOption(sub.selectedOption);
    } else if (unsubmittedSelections[currentMcq.id] !== undefined) {
      setSelectedMcqOption(unsubmittedSelections[currentMcq.id]);
    } else {
      setSelectedMcqOption(null);
    }
  }, [currentMcqIndex, selectedMcqTopic, currentMcq?.id, submittedMcqs, unsubmittedSelections]);

  const handleSelectOption = (optIdx) => {
    if (!currentMcq) return;
    setSelectedMcqOption(optIdx);
    const newUnsub = { ...unsubmittedSelections, [currentMcq.id]: optIdx };
    setUnsubmittedSelections(newUnsub);
    try {
      localStorage.setItem('java_ce2_mcq_unsubmitted', JSON.stringify(newUnsub));
    } catch (e) {}
  };

  const handleClearSelection = () => {
    if (!currentMcq) return;
    setSelectedMcqOption(null);
    const newUnsub = { ...unsubmittedSelections };
    delete newUnsub[currentMcq.id];
    setUnsubmittedSelections(newUnsub);
    try {
      localStorage.setItem('java_ce2_mcq_unsubmitted', JSON.stringify(newUnsub));
    } catch (e) {}
  };

  const handleSubmitMcq = () => {
    if (!currentMcq) return;
    const optToSubmit = selectedMcqOption !== null 
      ? selectedMcqOption 
      : unsubmittedSelections[currentMcq.id];

    if (optToSubmit === undefined || optToSubmit === null) return;

    const isCorrect = optToSubmit === currentMcq.answerIndex;
    const newSubmissions = {
      ...submittedMcqs,
      [currentMcq.id]: {
        selectedOption: optToSubmit,
        isSubmitted: true,
        isCorrect: isCorrect
      }
    };

    setSubmittedMcqs(newSubmissions);

    const newUnsub = { ...unsubmittedSelections };
    delete newUnsub[currentMcq.id];
    setUnsubmittedSelections(newUnsub);

    try {
      localStorage.setItem('java_ce2_mcq_submitted', JSON.stringify(newSubmissions));
      localStorage.setItem('java_ce2_mcq_unsubmitted', JSON.stringify(newUnsub));
    } catch (e) {}
  };

  
  const handleResetCodingSolved = () => {
    setSolvedQuestions(new Set());
    setSubmissionsMap({});
    try {
      localStorage.removeItem('java_ce2_solved');
      localStorage.removeItem('java_ce2_submissions');
    } catch (e) {}
  };

  const handleResetAllMcqs = () => {
    setSubmittedMcqs({});
    setReviewedMcqs(new Set());
    setUnsubmittedSelections({});
    setSelectedMcqOption(null);
    try {
      localStorage.removeItem('java_ce2_mcq_submitted');
      localStorage.removeItem('java_ce2_mcq_reviewed');
      localStorage.removeItem('java_ce2_mcq_unsubmitted');
    } catch (e) {}
  };

  const handleResetCurrentMcq = () => {
    if (!currentMcq) return;
    const newSubmissions = { ...submittedMcqs };
    delete newSubmissions[currentMcq.id];
    setSubmittedMcqs(newSubmissions);

    const newUnsub = { ...unsubmittedSelections };
    delete newUnsub[currentMcq.id];
    setUnsubmittedSelections(newUnsub);
    setSelectedMcqOption(null);

    try {
      localStorage.setItem('java_ce2_mcq_submitted', JSON.stringify(newSubmissions));
      localStorage.setItem('java_ce2_mcq_unsubmitted', JSON.stringify(newUnsub));
    } catch (e) {}
  };

  const toggleMarkForReview = () => {
    setReviewedMcqs(prev => {
      const nextSet = new Set(prev);
      if (nextSet.has(currentMcq.id)) {
        nextSet.delete(currentMcq.id);
      } else {
        nextSet.add(currentMcq.id);
      }
      return nextSet;
    });
  };

  const calculateMcqScore = () => {
    let score = 0;
    Object.values(submittedMcqs).forEach(sub => {
      if (sub.isCorrect) score++;
    });
    return score;
  };

  const handleCodeChange = (newCode) => {
    setCode(newCode);
    if (currentQuestion) {
      const draftKey = activeVersion ? `${currentQuestion.id}_${activeVersion.id}` : currentQuestion.id;
      setDraftsMap(prev => ({
        ...prev,
        [draftKey]: newCode
      }));
    }
  };

  const handleSaveNote = () => {
    if (currentQuestion) {
      setNotesMap(prev => ({
        ...prev,
        [currentQuestion.id]: currentNote
      }));
      setIsNoteSaved(true);
      setTimeout(() => setIsNoteSaved(false), 2000);
    }
  };

  const handleResetCode = () => {
    if (currentQuestion) {
      const draftKey = activeVersion ? `${currentQuestion.id}_${activeVersion.id}` : currentQuestion.id;
      const starter = activeVersion
        ? (activeVersion.starter || '')
        : (mode === 'leetcode' ? currentQuestion.leetcodeStarter : (currentQuestion.standardStarter || ''));
      setCode(starter);
      setDraftsMap(prev => {
        const nextMap = { ...prev };
        delete nextMap[draftKey];
        return nextMap;
      });
    }
  };

  // Run Code (Dry Run Test Cases)
  const runCode = async () => {
    if (!currentQuestion) return;
    setIsRunning(true);
    setTestResults(null);

    try {
      const response = await fetch(RUN_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: currentQuestion.id,
          versionId: activeVersion?.id,
          code: code,
          userCode: code,
          mode: mode,
          testCases: activeVersion?.testCases || currentQuestion.testCases,
          headerCode: activeVersion?.headerCode || currentQuestion.headerCode,
          footerCode: activeVersion?.footerCode || currentQuestion.footerCode
        })
      });

      const data = await response.json();
      setTestResults(data);
      setSelectedTestCaseIdx(0);
    } catch (error) {
      setTestResults({
        error: 'Failed to execute code. Please try again or check server connection.'
      });
    } finally {
      setIsRunning(false);
    }
  };

  // Submit Solution (Official Evaluation)
  const submitSolution = async () => {
    if (!currentQuestion) return;
    setIsSubmitting(true);

    try {
      const response = await fetch(RUN_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: currentQuestion.id,
          versionId: activeVersion?.id,
          code: code,
          userCode: code,
          mode: mode,
          testCases: activeVersion?.testCases || currentQuestion.testCases,
          headerCode: activeVersion?.headerCode || currentQuestion.headerCode,
          footerCode: activeVersion?.footerCode || currentQuestion.footerCode
        })
      });

      const data = await response.json();
      setTestResults(data);
      setSelectedTestCaseIdx(0);

      const resList = data.results || data.testResults || [];
      const allPassed = resList.length > 0 && resList.every(r => r.passed);

      if (allPassed) {
        setSolvedQuestions(prev => {
          const updated = new Set(prev).add(Number(currentQuestion.id));
          try {
            localStorage.setItem('java_ce2_solved', JSON.stringify(Array.from(updated)));
          } catch (e) {}
          return updated;
        });
      }

      const newSubmission = {
        id: Date.now(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        date: new Date().toLocaleDateString(),
        code: code,
        success: allPassed,
        isCompileError: !!data.isCompileError,
        compileError: data.compileError || data.error,
        results: resList
      };

      setSubmissionsMap(prev => ({
        ...prev,
        [currentQuestion.id]: [newSubmission, ...(prev[currentQuestion.id] || [])]
      }));

      setSubmissionModal({
        success: allPassed,
        isCompileError: !!data.isCompileError,
        compileError: data.compileError || data.error,
        total: resList.length,
        passedCount: resList.filter(r => r.passed).length
      });

    } catch (error) {
      setTestResults({
        error: 'Failed to execute code. Please try again or check server connection.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentSubmissions = currentQuestion ? (submissionsMap[currentQuestion.id] || []) : [];

  useEffect(() => {
    if (!currentUser) return;
    localStorage.setItem(`${userPrefix}drafts`, JSON.stringify(draftsMap));
    localStorage.setItem(`${userPrefix}submissions`, JSON.stringify(submissionsMap));
    localStorage.setItem(`${userPrefix}notes`, JSON.stringify(notesMap));
    localStorage.setItem(`${userPrefix}mcq_submitted`, JSON.stringify(submittedMcqs));
    localStorage.setItem(`${userPrefix}mcq_reviewed`, JSON.stringify(Array.from(reviewedMcqs)));
    localStorage.setItem(`${userPrefix}solved`, JSON.stringify(Array.from(solvedQuestions)));
  }, [currentUser, userPrefix, draftsMap, submissionsMap, notesMap, submittedMcqs, reviewedMcqs, solvedQuestions]);

  if (!currentUser) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <div className="app-container">
      {/* Top Header */}
      <header className="app-header">
        <div className="brand">
          <span className="logo-badge">JAVA OOPS</span>
          <span className="brand-title">Practice Arena</span>

          {/* Section Switcher */}
          <div style={{ display: 'flex', gap: '8px', marginLeft: '20px' }}>
            <button
              onClick={() => setActiveSection('coding')}
              className={`tab-btn ${activeSection === 'coding' ? 'active' : ''}`}
            >
              <Code2 size={16} />
              <span>Section B: Coding ({questions.length})</span>
            </button>
            <button
              onClick={() => setActiveSection('mcq')}
              className={`tab-btn ${activeSection === 'mcq' ? 'active' : ''}`}
            >
              <CheckSquare size={16} />
              <span>Section A: Exam MCQs ({mcqsData.length})</span>
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="stats-bar">
          <div className="stat-chip" style={{ gap: '6px' }}>
            <Award size={16} color="#10b981" />
            <span>Coding Solved:</span> {solvedQuestions.size} / {questions.length}
            <button
              onClick={handleResetCodingSolved}
              style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', marginLeft: '4px', padding: '2px' }}
              title="Reset all solved checkmarks to 0"
            >
              <RotateCcw size={12} />
            </button>
          </div>
          <div className="stat-chip">
            <CheckCircle2 size={16} color="#3b82f6" />
            <span>MCQ Score:</span> {calculateMcqScore()} / {mcqsData.length}
          </div>
          <div className="stat-chip" style={{ gap: '8px', background: '#0f172a', border: '1px solid #334155' }}>
            <span style={{ color: '#38bdf8', fontWeight: 600 }}>{currentUser.name}</span>
            <button
              onClick={handleLogout}
              style={{ background: '#1e293b', border: 'none', color: '#f87171', cursor: 'pointer', padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 600 }}
              title={`Signed in as ${currentUser.email}`}
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      {activeSection === 'mcq' ? (
        /* SECTION A: MCQ EXAM PORTAL */
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden', background: '#0b0f19' }}>
          
          {/* Main Question Display Area */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '24px 32px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span className="badge medium">MCQ {currentMcqIndex + 1} of {filteredMcqs.length}</span>
                <span className="topic-badge">{currentMcq.topic}</span>
                {reviewedMcqs.has(currentMcq.id) && (
                  <span className="badge" style={{ background: 'rgba(245, 158, 11, 0.2)', color: '#f59e0b', border: '1px solid rgba(245, 158, 11, 0.4)' }}>
                    ★ MARKED FOR REVIEW
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {currentMcqSubmission && (
                  <button
                    onClick={handleResetCurrentMcq}
                    className="action-btn"
                    style={{ background: 'rgba(245, 158, 11, 0.15)', borderColor: 'rgba(245, 158, 11, 0.4)', color: '#fbbf24', padding: '6px 12px', fontSize: '12px' }}
                    title="Reset this question to re-attempt"
                  >
                    <RotateCcw size={14} />
                    <span>Reset This Question</span>
                  </button>
                )}

                <button
                  onClick={handleResetAllMcqs}
                  className="action-btn"
                  style={{ background: 'rgba(239, 68, 68, 0.15)', borderColor: 'rgba(239, 68, 68, 0.4)', color: '#f87171', padding: '6px 12px', fontSize: '12px' }}
                  title="Reset all MCQ attempts to try again"
                >
                  <RotateCcw size={14} />
                  <span>Reset All MCQs</span>
                </button>

                {currentMcqSubmission && (
                  <span className={`status-tag ${currentMcqSubmission.isCorrect ? 'success' : 'error'}`}>
                    {currentMcqSubmission.isCorrect ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                    <span>{currentMcqSubmission.isCorrect ? 'CORRECT ANSWER' : 'INCORRECT ANSWER'}</span>
                  </span>
                )}
              </div>
            </div>

            {/* Question Card */}
            <div className="section-box" style={{ background: '#131b2e', borderColor: '#233152', padding: '24px', flex: 1 }}>
              <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#fff', marginBottom: '16px', lineHeight: 1.5 }}>
                {currentMcq.question}
              </h2>

              {currentMcq.code && (
                <pre className="code-pre" style={{ marginBottom: '20px', padding: '16px', fontSize: '13px' }}>
                  {currentMcq.code}
                </pre>
              )}

              {/* Options */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', margin: '20px 0' }}>
                {currentMcq.options.map((opt, oIdx) => {
                  const currentSelectedOpt = currentMcqSubmission
                    ? currentMcqSubmission.selectedOption
                    : (unsubmittedSelections[currentMcq?.id] !== undefined ? unsubmittedSelections[currentMcq?.id] : null);
                  const isOptionSelected = currentSelectedOpt === oIdx;
                  const isSubmitted = !!currentMcqSubmission;
                  const isOptionCorrect = oIdx === currentMcq.answerIndex;

                  let borderColor = '#233152';
                  let bgColor = '#090d16';
                  let textColor = '#cbd5e1';

                  if (isSubmitted) {
                    if (isOptionCorrect) {
                      borderColor = '#10b981';
                      bgColor = 'rgba(16, 185, 129, 0.18)';
                      textColor = '#10b981';
                    } else if (isOptionSelected && !isOptionCorrect) {
                      borderColor = '#ef4444';
                      bgColor = 'rgba(239, 68, 68, 0.18)';
                      textColor = '#f87171';
                    }
                  } else if (isOptionSelected) {
                    borderColor = '#3b82f6';
                    bgColor = 'rgba(59, 130, 246, 0.2)';
                    textColor = '#60a5fa';
                  }

                  useEffect(() => {
    if (!currentUser) return;
    localStorage.setItem(`${userPrefix}drafts`, JSON.stringify(draftsMap));
    localStorage.setItem(`${userPrefix}submissions`, JSON.stringify(submissionsMap));
    localStorage.setItem(`${userPrefix}notes`, JSON.stringify(notesMap));
    localStorage.setItem(`${userPrefix}mcq_submitted`, JSON.stringify(submittedMcqs));
    localStorage.setItem(`${userPrefix}mcq_reviewed`, JSON.stringify(Array.from(reviewedMcqs)));
    localStorage.setItem(`${userPrefix}solved`, JSON.stringify(Array.from(solvedQuestions)));
  }, [currentUser, userPrefix, draftsMap, submissionsMap, notesMap, submittedMcqs, reviewedMcqs, solvedQuestions]);

  if (!currentUser) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
                    <button
                      key={oIdx}
                      disabled={isSubmitted}
                      onClick={() => handleSelectOption(oIdx)}
                      style={{
                        display: 'flex',
                        justify: 'space-between',
                        alignItems: 'center',
                        padding: '14px 18px',
                        borderRadius: '10px',
                        border: `1.5px solid ${borderColor}`,
                        background: bgColor,
                        color: textColor,
                        textAlign: 'left',
                        fontSize: '14px',
                        fontFamily: 'var(--font-code)',
                        fontWeight: isOptionSelected || (isSubmitted && isOptionCorrect) ? 700 : 500,
                        cursor: isSubmitted ? 'default' : 'pointer',
                        transition: 'all 0.15s ease',
                        boxShadow: isOptionSelected && !isSubmitted ? '0 0 12px rgba(59, 130, 246, 0.3)' : 'none'
                      }}
                    >
                      <span>{String.fromCharCode(65 + oIdx)}. {opt}</span>
                      {isSubmitted && isOptionCorrect && <Check size={18} color="#10b981" />}
                      {isSubmitted && isOptionSelected && !isOptionCorrect && <X size={18} color="#ef4444" />}
                    </button>
                  );
                })}
              </div>

              {/* Explanation */}
              {currentMcqSubmission && (
                <div style={{ marginTop: '20px', padding: '16px', background: '#090d16', borderRadius: '10px', border: '1px solid #1e293b', fontSize: '13px', color: '#94a3b8' }}>
                  <strong style={{ color: '#38bdf8', display: 'block', marginBottom: '6px', fontSize: '14px' }}>Explanation:</strong>
                  {currentMcq.explanation}
                </div>
              )}
            </div>

            {/* Bottom Controls */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px' }}>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  onClick={toggleMarkForReview}
                  className="action-btn"
                  style={{
                    background: reviewedMcqs.has(currentMcq.id) ? 'rgba(245, 158, 11, 0.2)' : 'rgba(30, 41, 59, 0.8)',
                    borderColor: reviewedMcqs.has(currentMcq.id) ? '#f59e0b' : 'var(--border-color)',
                    color: reviewedMcqs.has(currentMcq.id) ? '#f59e0b' : 'var(--text-main)'
                  }}
                >
                  {reviewedMcqs.has(currentMcq.id) ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
                  <span>{reviewedMcqs.has(currentMcq.id) ? 'Unmark Review' : 'Mark for Review'}</span>
                </button>

                {!currentMcqSubmission && unsubmittedSelections[currentMcq?.id] !== undefined && (
                  <button
                    onClick={handleClearSelection}
                    className="action-btn"
                  >
                    <RefreshCw size={14} />
                    <span>Clear Selection</span>
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                {!currentMcqSubmission ? (
                  <button
                    disabled={selectedMcqOption === null && unsubmittedSelections[currentMcq?.id] === undefined}
                    onClick={handleSubmitMcq}
                    className="action-btn submit"
                    style={{ padding: '10px 24px', fontSize: '14px' }}
                  >
                    <Send size={16} />
                    <span>Submit Answer</span>
                  </button>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '13px', color: '#10b981', fontWeight: 700 }}>Answer Submitted</span>
                    <button
                      onClick={handleResetCurrentMcq}
                      className="action-btn"
                      style={{ background: 'rgba(245, 158, 11, 0.15)', borderColor: 'rgba(245, 158, 11, 0.4)', color: '#fbbf24', padding: '8px 16px', fontSize: '13px' }}
                      title="Reset this question to re-attempt"
                    >
                      <RotateCcw size={14} />
                      <span>Reset This Question</span>
                    </button>
                  </div>
                )}

                <div style={{ display: 'flex', gap: '6px', marginLeft: '12px' }}>
                  <button
                    disabled={currentMcqIndex === 0}
                    onClick={() => setCurrentMcqIndex(prev => Math.max(0, prev - 1))}
                    className="action-btn"
                  >
                    <ChevronLeft size={16} />
                    <span>Previous</span>
                  </button>
                  <button
                    disabled={currentMcqIndex === filteredMcqs.length - 1}
                    onClick={() => setCurrentMcqIndex(prev => Math.min(filteredMcqs.length - 1, prev + 1))}
                    className="action-btn run"
                  >
                    <span>Next</span>
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </div>

          </div>

          {/* Right Question Palette */}
          <div style={{ width: '300px', borderLeft: '1px solid var(--border-color)', background: '#0f172a', padding: '20px 16px', display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
            <div style={{ marginBottom: '16px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#fff', marginBottom: '8px' }}>Question Palette</h3>
              <select
                value={selectedMcqTopic}
                onChange={e => { setSelectedMcqTopic(e.target.value); setCurrentMcqIndex(0); }}
                className="select-dropdown"
                style={{ width: '100%' }}
              >
                {mcqTopics.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', flex: 1, alignContent: 'start', overflowY: 'auto', paddingRight: '6px' }}>
              {filteredMcqs.map((m, idx) => {
                const sub = submittedMcqs[m.id];
                const isReviewed = reviewedMcqs.has(m.id);
                const isCurrent = currentMcqIndex === idx;

                let bg = 'rgba(30, 41, 59, 0.6)';
                let border = '#233152';
                let color = '#94a3b8';

                const isUnsubmittedSelected = unsubmittedSelections[m.id] !== undefined;

                if (sub) {
                  if (sub.isCorrect) {
                    bg = 'rgba(16, 185, 129, 0.25)';
                    border = '#10b981';
                    color = '#10b981';
                  } else {
                    bg = 'rgba(239, 68, 68, 0.25)';
                    border = '#ef4444';
                    color = '#f87171';
                  }
                } else if (isUnsubmittedSelected) {
                  bg = 'rgba(234, 179, 8, 0.25)';
                  border = '#eab308';
                  color = '#fde047';
                } else if (isReviewed) {
                  bg = 'rgba(245, 158, 11, 0.2)';
                  border = '#f59e0b';
                  color = '#f59e0b';
                }

                if (isCurrent) {
                  border = '#3b82f6';
                }

                useEffect(() => {
    if (!currentUser) return;
    localStorage.setItem(`${userPrefix}drafts`, JSON.stringify(draftsMap));
    localStorage.setItem(`${userPrefix}submissions`, JSON.stringify(submissionsMap));
    localStorage.setItem(`${userPrefix}notes`, JSON.stringify(notesMap));
    localStorage.setItem(`${userPrefix}mcq_submitted`, JSON.stringify(submittedMcqs));
    localStorage.setItem(`${userPrefix}mcq_reviewed`, JSON.stringify(Array.from(reviewedMcqs)));
    localStorage.setItem(`${userPrefix}solved`, JSON.stringify(Array.from(solvedQuestions)));
  }, [currentUser, userPrefix, draftsMap, submissionsMap, notesMap, submittedMcqs, reviewedMcqs, solvedQuestions]);

  if (!currentUser) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
                  <button
                    key={m.id}
                    onClick={() => setCurrentMcqIndex(idx)}
                    style={{
                      height: '42px',
                      borderRadius: '8px',
                      border: `2px solid ${border}`,
                      background: bg,
                      color: color,
                      fontWeight: 800,
                      fontSize: '13px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: isCurrent ? '0 0 10px rgba(59, 130, 246, 0.4)' : 'none'
                    }}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

        </div>
      ) : (
        /* SECTION B: CODING ARENA */
        <div className="main-container">
          {/* Problem Panel */}
          <div className="problem-panel">
            <div className="panel-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <select
                  value={selectedTopic}
                  onChange={e => setSelectedTopic(e.target.value)}
                  className="select-dropdown"
                  style={{ maxWidth: '140px' }}
                >
                  {topics.map(t => <option key={t} value={t}>{t}</option>)}
                </select>

                <select
                  value={currentQIndex}
                  onChange={e => setCurrentQIndex(Number(e.target.value))}
                  className="select-dropdown"
                >
                  {filteredQuestions.map((q, idx) => {
                    const isImp = IMPORTANT_QUESTION_IDS.has(Number(q.id));
                    useEffect(() => {
    if (!currentUser) return;
    localStorage.setItem(`${userPrefix}drafts`, JSON.stringify(draftsMap));
    localStorage.setItem(`${userPrefix}submissions`, JSON.stringify(submissionsMap));
    localStorage.setItem(`${userPrefix}notes`, JSON.stringify(notesMap));
    localStorage.setItem(`${userPrefix}mcq_submitted`, JSON.stringify(submittedMcqs));
    localStorage.setItem(`${userPrefix}mcq_reviewed`, JSON.stringify(Array.from(reviewedMcqs)));
    localStorage.setItem(`${userPrefix}solved`, JSON.stringify(Array.from(solvedQuestions)));
  }, [currentUser, userPrefix, draftsMap, submissionsMap, notesMap, submittedMcqs, reviewedMcqs, solvedQuestions]);

  if (!currentUser) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
                      <option key={q.id} value={questions.findIndex(item => item.id === q.id)}>
                        {isImp ? '★ ' : ''}Q{q.id}. {q.title} {solvedQuestions.has(Number(q.id)) ? '✓' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div style={{ display: 'flex', gap: '4px' }}>
                <button
                  disabled={currentQIndex === 0}
                  onClick={() => setCurrentQIndex(prev => Math.max(0, prev - 1))}
                  className="action-btn"
                  style={{ padding: '6px 10px' }}
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  disabled={currentQIndex === questions.length - 1}
                  onClick={() => setCurrentQIndex(prev => Math.min(questions.length - 1, prev + 1))}
                  className="action-btn"
                  style={{ padding: '6px 10px' }}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            {/* Problem Navigation Tabs */}
            <div className="panel-header" style={{ background: '#090d16', borderBottom: '1px solid var(--border-color)' }}>
              <div className="tab-group">
                <button
                  onClick={() => setActiveTab('problem')}
                  className={`tab-btn ${activeTab === 'problem' ? 'active' : ''}`}
                >
                  <FileText size={15} />
                  <span>Problem</span>
                </button>
                <button
                  onClick={() => setActiveTab('driver')}
                  className={`tab-btn ${activeTab === 'driver' ? 'active' : ''}`}
                >
                  <Eye size={15} />
                  <span>Driver Code</span>
                </button>
                <button
                  onClick={() => setActiveTab('submissions')}
                  className={`tab-btn ${activeTab === 'submissions' ? 'active' : ''}`}
                >
                  <History size={15} />
                  <span>Submissions ({currentSubmissions.length})</span>
                </button>
                <button
                  onClick={() => setActiveTab('notes')}
                  className={`tab-btn ${activeTab === 'notes' ? 'active' : ''}`}
                >
                  <StickyNote size={15} />
                  <span>Notes</span>
                </button>
              </div>
            </div>

            {/* Problem Body */}
            <div className="problem-content">
              {currentQuestion && activeTab === 'problem' && (
                <div>
                  <div className="question-heading">
                    <h2 className="question-title" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      {IMPORTANT_QUESTION_IDS.has(Number(currentQuestion.id)) && (
                        <span style={{ color: '#ef4444', fontSize: '22px', lineHeight: 1 }} title="Important Exam Question">★</span>
                      )}
                      <span>Q{currentQuestion.id}. {currentQuestion.title}</span>
                      {IMPORTANT_QUESTION_IDS.has(Number(currentQuestion.id)) && (
                        <span style={{
                          backgroundColor: 'rgba(239, 68, 68, 0.18)',
                          color: '#f87171',
                          border: '1px solid rgba(239, 68, 68, 0.4)',
                          borderRadius: '6px',
                          fontSize: '11px',
                          padding: '2px 8px',
                          fontWeight: 700,
                          letterSpacing: '0.5px'
                        }}>
                          ★ IMPORTANT (EXAM POV)
                        </span>
                      )}
                      {solvedQuestions.has(Number(currentQuestion.id)) && (
                        <span style={{ color: '#10b981', marginLeft: '4px', fontSize: '15px', fontWeight: 600 }}>✓ SOLVED</span>
                      )}
                    </h2>
                    <span className={`badge ${currentQuestion.difficulty ? currentQuestion.difficulty.toLowerCase() : 'medium'}`}>
                      {currentQuestion.difficulty}
                    </span>
                  </div>

                  {/* Single Unified Problem Statement Box */}
                  <div className="section-box">
                    <div className="section-title">
                      <FileText size={15} color="#38bdf8" /> Problem Statement
                      {activeVersion && (
                        <span style={{ fontSize: '11px', background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', padding: '2px 8px', borderRadius: '4px', fontWeight: 600, marginLeft: 'auto' }}>
                          {activeVersion.shortLabel || activeVersion.name}
                        </span>
                      )}
                    </div>
                    <div className="problem-text" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6, color: '#e2e8f0', fontSize: '14px' }}>
                      {activeVersion?.description || currentQuestion.description}
                    </div>
                  </div>

                  <div className="section-box">
                    <div className="section-title" style={{ color: '#818cf8' }}>
                      <Tag size={14} color="#818cf8" /> Input & Output Format
                    </div>
                    <div style={{ fontSize: '14px', color: '#cbd5e1', lineHeight: 1.6 }}>
                      <p style={{ marginBottom: '8px' }}><strong style={{ color: '#a5b4fc' }}>Input:</strong> {currentQuestion.inputFormat}</p>
                      <p style={{ marginBottom: currentQuestion.constraints ? '8px' : '0' }}><strong style={{ color: '#a5b4fc' }}>Output:</strong> {currentQuestion.outputFormat}</p>
                      {currentQuestion.constraints && (
                        <p><strong style={{ color: '#a5b4fc' }}>Constraints:</strong> {currentQuestion.constraints}</p>
                      )}
                    </div>
                  </div>

                  <div className="section-box">
                    <div className="section-title" style={{ color: '#f59e0b' }}>
                      <CheckCircle2 size={14} color="#f59e0b" /> Sample Test Case
                    </div>
                    <div className="sample-block">
                      <div className="sample-label">Sample Input</div>
                      <div className="sample-val">{activeVersion?.sampleInput || currentQuestion.sampleInput}</div>
                    </div>
                    <div className="sample-block" style={{ marginTop: '12px' }}>
                      <div className="sample-label">Sample Output</div>
                      <div className="sample-val">{activeVersion?.sampleOutput || currentQuestion.sampleOutput}</div>
                    </div>
                  </div>
                </div>
              )}

              {currentQuestion && activeTab === 'driver' && (
                <div>
                  <div className="section-box">
                    <div className="section-title" style={{ color: '#38bdf8' }}>Header Driver Code</div>
                    <pre className="code-pre">{currentQuestion.headerCode}</pre>
                  </div>
                  <div className="section-box">
                    <div className="section-title" style={{ color: '#38bdf8' }}>Footer Driver Code</div>
                    <pre className="code-pre">{currentQuestion.footerCode}</pre>
                  </div>
                </div>
              )}

              {currentQuestion && activeTab === 'submissions' && (
                <div>
                  <div className="section-title" style={{ color: '#38bdf8', marginBottom: '16px' }}>
                    <History size={16} /> Submission History ({currentSubmissions.length})
                  </div>

                  {currentSubmissions.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)', fontSize: '13px' }}>
                      No submissions recorded for Q{currentQuestion.id} yet.<br/>
                      Click <strong>Submit Solution</strong> on the right to test and log your answer!
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                      {currentSubmissions.map(sub => (
                        <div key={sub.id} className="submission-card">
                          <div className="sub-card-header">
                            <span className={`status-tag ${sub.success ? 'success' : 'error'}`}>
                              {sub.success ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                              <span>{sub.success ? 'ACCEPTED' : (sub.isCompileError ? 'COMPILE ERROR' : 'WRONG ANSWER')}</span>
                            </span>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                              <span className="sub-time">{sub.date || ''} {sub.timestamp}</span>
                              <button
                                onClick={() => handleCodeChange(sub.code)}
                                className="action-btn"
                                style={{ padding: '4px 8px', fontSize: '11px' }}
                              >
                                <ExternalLink size={12} />
                                <span>Load Code</span>
                              </button>
                            </div>
                          </div>

                          <pre className="sub-code-snippet">{sub.code}</pre>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {currentQuestion && activeTab === 'notes' && (
                <div className="section-box">
                  <div className="section-title" style={{ color: '#f59e0b' }}>
                    <StickyNote size={14} /> Personal Study Notes
                  </div>
                  <textarea
                    value={currentNote}
                    onChange={e => setCurrentNote(e.target.value)}
                    placeholder="Write your notes, key takeaways, or solution approach for this question..."
                    className="notes-textarea"
                  />
                  <button
                    onClick={handleSaveNote}
                    className="action-btn run"
                    style={{ marginTop: '14px' }}
                  >
                    <Save size={15} />
                    <span>{isNoteSaved ? 'Saved!' : 'Save Notes'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Code Editor Panel */}
          <div className="editor-panel">
            <div className="editor-controls">
              <div className="mode-toggle">
                {currentQuestion?.versions && currentQuestion.versions.length > 0 ? (
                  currentQuestion.versions.map(v => (
                    <button
                      key={v.id}
                      onClick={() => setActiveVersionId(v.id)}
                      className={`mode-btn ${activeVersion?.id === v.id ? 'active' : ''}`}
                      style={activeVersion?.id === v.id ? { background: '#2563eb', color: '#fff', borderColor: '#3b82f6', fontWeight: 600 } : {}}
                    >
                      {v.shortLabel || v.name}
                    </button>
                  ))
                ) : (
                  <>
                    <button
                      onClick={() => setMode('leetcode')}
                      className={`mode-btn ${mode === 'leetcode' ? 'active' : ''}`}
                    >
                      LeetCode / Testpad Signature
                    </button>
                    <button
                      onClick={() => setMode('standard')}
                      className={`mode-btn ${mode === 'standard' ? 'active' : ''}`}
                    >
                      Standard Scanner Mode
                    </button>
                  </>
                )}
              </div>

              <div className="btn-group">
                <button
                  onClick={handleResetCode}
                  className="action-btn"
                  title="Reset code to initial starter template"
                >
                  <RotateCcw size={15} />
                  <span>Reset Code</span>
                </button>

                <button
                  onClick={runCode}
                  disabled={isRunning || isSubmitting}
                  className="action-btn run"
                >
                  <Play size={15} fill="#fff" />
                  <span>{isRunning ? 'Compiling...' : 'Run Code'}</span>
                </button>

                <button
                  onClick={submitSolution}
                  disabled={isRunning || isSubmitting}
                  className="action-btn submit"
                >
                  <Send size={15} />
                  <span>{isSubmitting ? 'Submitting...' : 'Submit Solution'}</span>
                </button>
              </div>
            </div>

            {/* Editor Wrapper */}
            <div className="editor-wrapper">
              <Editor
                height="100%"
                defaultLanguage="java"
                theme="vs-dark"
                value={code}
                onChange={handleCodeChange}
                options={{
                  fontSize: 13,
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  tabSize: 4
                }}
              />
            </div>

            {/* Dedicated Terminal Panel */}
            {(() => {
              const resList = testResults ? (testResults.results || testResults.testResults || []) : [];
              const hasErr = testResults && (testResults.error || testResults.compileError);
              const errMsg = testResults && (testResults.compileError || testResults.error);
              const allPassed = resList.length > 0 && resList.every(r => r && r.passed);
              const selectedRes = resList[selectedTestCaseIdx] || resList[0];

              useEffect(() => {
    if (!currentUser) return;
    localStorage.setItem(`${userPrefix}drafts`, JSON.stringify(draftsMap));
    localStorage.setItem(`${userPrefix}submissions`, JSON.stringify(submissionsMap));
    localStorage.setItem(`${userPrefix}notes`, JSON.stringify(notesMap));
    localStorage.setItem(`${userPrefix}mcq_submitted`, JSON.stringify(submittedMcqs));
    localStorage.setItem(`${userPrefix}mcq_reviewed`, JSON.stringify(Array.from(reviewedMcqs)));
    localStorage.setItem(`${userPrefix}solved`, JSON.stringify(Array.from(solvedQuestions)));
  }, [currentUser, userPrefix, draftsMap, submissionsMap, notesMap, submittedMcqs, reviewedMcqs, solvedQuestions]);

  if (!currentUser) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
                <div className="terminal-panel">
                  <div className="terminal-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 700, color: '#38bdf8' }}>
                      <Terminal size={16} />
                      <span>Execution Output Terminal</span>
                    </div>
                    {testResults && !hasErr && resList.length > 0 && (
                      <span className={`status-tag ${allPassed ? 'success' : 'error'}`}>
                        {allPassed ? 'ALL TEST CASES PASSED' : 'SOME TEST CASES FAILED'}
                      </span>
                    )}
                  </div>

                  <div className="terminal-body">
                    {!testResults && (
                      <div className="terminal-placeholder">
                        Click "Run Code" or "Submit Solution" to evaluate your Java solution against test cases.
                      </div>
                    )}

                    {hasErr && (
                      <div className="compile-error-box">
                        {errMsg}
                      </div>
                    )}

                    {!hasErr && resList.length > 0 && (
                      <div>
                        <div className="test-grid">
                          {resList.map((res, idx) => (
                            <div
                              key={idx}
                              onClick={() => setSelectedTestCaseIdx(idx)}
                              className={`test-card ${res.passed ? 'passed' : 'failed'} ${selectedTestCaseIdx === idx ? 'active' : ''}`}
                            >
                              {res.passed ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                              <span>Case {idx + 1}</span>
                              {res.executionTimeMs && <span className="time-badge">{res.executionTimeMs}ms</span>}
                            </div>
                          ))}
                        </div>

                        {selectedRes && (
                          <div className="diff-box">
                            <div className="diff-row">
                              <div className="diff-label">INPUT</div>
                              <div className="diff-value">{selectedRes.input}</div>
                            </div>
                            <div className="diff-row">
                              <div className="diff-label">EXPECTED OUTPUT</div>
                              <div className="diff-value correct">{selectedRes.expectedOutput}</div>
                            </div>
                            <div className="diff-row">
                              <div className="diff-label">ACTUAL OUTPUT</div>
                              <div className={`diff-value ${selectedRes.passed ? 'correct' : 'wrong'}`}>
                                {selectedRes.actualOutput || (selectedRes.stderr ? ('Error: ' + selectedRes.stderr) : 'No output')}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Submission Result Modal */}
      {submissionModal && (
        <div className="modal-overlay" onClick={() => setSubmissionModal(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-title">Submission Result</span>
              <button className="close-btn" onClick={() => setSubmissionModal(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="modal-body">
              <div className={`result-banner ${submissionModal.success ? 'success' : (submissionModal.isCompileError ? 'compile-err' : 'failed')}`}>
                {submissionModal.success ? <CheckCircle2 size={32} /> : <XCircle size={32} />}
                <div>
                  <div className="banner-title">
                    {submissionModal.success ? 'ACCEPTED' : (submissionModal.isCompileError ? 'COMPILATION ERROR' : 'WRONG ANSWER')}
                  </div>
                  <div className="banner-sub">
                    {submissionModal.success 
                      ? 'Congratulations! All test cases passed successfully.' 
                      : `Passed ${submissionModal.passedCount} out of ${submissionModal.total} test cases.`}
                  </div>
                </div>
              </div>

              {submissionModal.compileError && (
                <div className="compile-error-box" style={{ marginTop: '14px' }}>
                  {submissionModal.compileError}
                </div>
              )}
            </div>

            <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button 
                className="action-btn" 
                onClick={() => setSubmissionModal(null)}
                style={{ padding: '8px 18px', fontSize: '13px' }}
              >
                <span>Stay on Problem</span>
              </button>

              <button 
                className="action-btn run" 
                disabled={currentQIndex === questions.length - 1}
                onClick={() => {
                  setSubmissionModal(null);
                  setCurrentQIndex(prev => Math.min(questions.length - 1, prev + 1));
                }}
                style={{ 
                  padding: '8px 20px', 
                  fontSize: '13px', 
                  background: submissionModal.success ? '#10b981' : '#3b82f6',
                  borderColor: submissionModal.success ? '#059669' : '#2563eb'
                }}
              >
                <span>Next Problem</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
