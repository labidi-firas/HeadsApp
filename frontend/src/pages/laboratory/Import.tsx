import { useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  ArrowLeft, Upload, FileSpreadsheet, AlertCircle, CheckCircle2, Download,
  ArrowRight, Trash2, Sparkles, RefreshCw, Check, X, AlertTriangle, Info,
  ChevronDown, ChevronUp, Database,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

interface ParsedRow {
  nom: string;
  prenom: string;
  email: string;
  specialite: string;
  [key: string]: any;
}

// ─── AI Analysis types ────────────────────────────────────────────────────────
interface RowIssue {
  type: string;
  severity: 'high' | 'medium' | 'low';
  field: string[];
  message: string;
  solutionText?: string;
  suggestedFix: Record<string, string> | null;
  autoFixable: boolean;
  duplicateOfRow?: number;
  existingRecord?: { id: string; nom: string; prenom: string; email: string; confidence: number };
}

interface GlobalIssue {
  type: string;
  severity: 'high' | 'medium' | 'low';
  confidence: number;
  problem: string;
  why?: string[];
  solutionText?: string;
  solution?: {
    type?: string;
    columns?: string[];
    mapping?: Record<string, string>;
    fields?: Record<string, string>;
    value?: string;
    target_column?: string;
    message?: string;
  } | null;
}

interface RowAnalysis {
  rowIndex: number;
  participant: { nom: string; prenom: string; email: string };
  issues: RowIssue[];
}

interface AnalysisResult {
  totalRows: number;
  rowsWithIssues: number;
  issues: RowAnalysis[];
  globalIssues?: GlobalIssue[];
}

// ─── Issue card helpers ───────────────────────────────────────────────────────
const SEVERITY_STYLE: Record<string, { border: string; bg: string; icon: string; badge: string }> = {
  high:   { border: '1px solid rgba(239,68,68,0.3)',   bg: 'rgba(254,242,242,0.8)',  icon: '#dc2626', badge: 'rgba(254,226,226,1)' },
  medium: { border: '1px solid rgba(234,179,8,0.35)',  bg: 'rgba(254,252,232,0.8)',  icon: '#b45309', badge: 'rgba(254,249,195,1)' },
  low:    { border: '1px solid rgba(8,145,178,0.25)',  bg: 'rgba(236,254,255,0.6)',  icon: '#0891b2', badge: 'rgba(207,250,254,1)' },
};

const TYPE_LABELS: Record<string, string> = {
  // Pre-flight structural
  email_in_name_field:            'Email in Name Field',
  name_in_email_field:            'Name in Email Field',
  full_name_in_nom:               'Full Name in One Field',
  // Email
  email_typo:                     'Email Typo',
  // Names
  name_swap:                      'Name Swap',
  name_ambiguous:                 'Ambiguous Names',
  // Dates
  date_format:                    'Date Format',
  date_inverted:                  'Inverted Date',
  date_possibly_inverted:         'Ambiguous Date',
  date_in_name_field:             'Date in Name Field',
  date_in_email_field:            'Date in Email Field',
  email_in_date_field:            'Email in Date Field',
  date_field_corrupted:           'Corrupted Date Field',
  composite_field_shift:          'Shifted Fields Detected',
  numeric_name_field:             'Numeric Value in Name Field',
  specialty_in_email_field:       'Specialty in Email Field',
  specialty_in_phone_field:       'Specialty in Phone Field',
  // Phone / numeric misplacements
  phone_in_email_field:           'Phone in Email Field',
  phone_in_name_field:            'Phone in Name Field',
  // Duplicates
  batch_duplicate:                'Duplicate (in file)',
  db_duplicate:                   'Already in Database',
};

export default function Import() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const eventId = searchParams.get('eventId');

  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ParsedRow[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({});
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>({});
  const [showResultsModal, setShowResultsModal] = useState(false);
  const [importResults, setImportResults] = useState<any>(null);

  // AI review state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  // decisions[rowIndex][issueIndex] = 'accepted' | 'rejected' | 'pending'
  const [decisions, setDecisions] = useState<Record<number, Record<number, 'accepted' | 'rejected' | 'pending'>>>({});
  const [globalDecisions, setGlobalDecisions] = useState<Record<number, 'accepted' | 'rejected' | 'pending'>>({});
  const [expandedRows, setExpandedRows] = useState<Record<number, boolean>>({});
  // editedFixes[rowIndex][issueIdx][field] = user-typed override value
  const [editedFixes, setEditedFixes] = useState<Record<number, Record<number, Record<string, string>>>>({});
  const [previewPage, setPreviewPage] = useState(1);
  const [previewPageSize, setPreviewPageSize] = useState(50);
  const [showOnlyIssues, setShowOnlyIssues] = useState(false);

  const requiredFields = ['nom', 'prenom', 'email', 'specialite'];
  const optionalFields = ['dateNaissance', 'carteIdentite', 'telephone', 'ville', 'codePostal', 'adresse', 'institution', 'fonction', 'notes'];

  const fieldLabels: Record<string, string> = {
    nom: 'Last Name',
    prenom: 'First Name',
    email: 'Email',
    specialite: 'Specialty',
    dateNaissance: 'Date of Birth',
    carteIdentite: 'ID Card',
    telephone: 'Phone',
    ville: 'City',
    codePostal: 'Postal Code',
    adresse: 'Address',
    institution: 'Institution',
    fonction: 'Function',
    notes: 'Notes',
  };

  // ─── File handling ──────────────────────────────────────────────────────────

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;
    const ext = selectedFile.name.split('.').pop()?.toLowerCase();
    if (!['csv', 'xlsx', 'xls'].includes(ext || '')) {
      toast.error('Invalid file format. Please upload CSV or Excel files only.');
      return;
    }
    setFile(selectedFile);
    setParsedData([]);
    setHeaders([]);
    setValidationErrors([]);
    setAnalysisResult(null);
    setDecisions({});
    setGlobalDecisions({});
    setEditedFixes({});
    setPreviewPage(1);
    parseFile(selectedFile);
  };

  const parseFile = async (file: File) => {
    setIsParsing(true);
    const ext = file.name.split('.').pop()?.toLowerCase();
    try {
      if (ext === 'csv') {
        Papa.parse(file, {
          header: true,
          skipEmptyLines: true,
          complete: (results) => {
            const hdrs = results.meta.fields || [];
            setHeaders(hdrs);
            setParsedData(results.data as ParsedRow[]);
            autoMapColumns(hdrs);
            setIsParsing(false);
            toast.success(`Parsed ${results.data.length} rows`, { duration: 2000 });
            scrollToMapping();
          },
          error: () => { toast.error('Error parsing CSV file'); setIsParsing(false); },
        });
      } else {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const data = new Uint8Array(e.target?.result as ArrayBuffer);
            const workbook = XLSX.read(data, { type: 'array' });
            const ws = workbook.Sheets[workbook.SheetNames[0]];
            const jsonData = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];
            if (jsonData.length < 2) { toast.error('File must contain headers and at least one row'); setIsParsing(false); return; }
            const hdrs = jsonData[0].map((h: any) => String(h || '').trim());
            const rows = jsonData.slice(1).map(row => {
              const obj: any = {};
              hdrs.forEach((h: string, i: number) => { obj[h] = row[i] !== undefined ? String(row[i]) : ''; });
              return obj;
            }).filter(row => Object.values(row).some(v => v !== ''));
            setHeaders(hdrs);
            setParsedData(rows);
            autoMapColumns(hdrs);
            setIsParsing(false);
            toast.success(`Parsed ${rows.length} rows`, { duration: 2000 });
            scrollToMapping();
          } catch { toast.error('Error parsing Excel file'); setIsParsing(false); }
        };
        reader.readAsArrayBuffer(file);
      }
    } catch { toast.error('Error parsing file'); setIsParsing(false); }
  };

  const scrollToMapping = () => {
    setTimeout(() => {
      document.querySelector('[data-section="column-mapping"]')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 300);
  };

  const autoMapColumns = (hdrs: string[]) => {
    const mappings: Record<string, string[]> = {
      nom: ['nom', 'last name', 'lastname', 'surname', 'family name'],
      prenom: ['prenom', 'prénom', 'first name', 'firstname', 'given name'],
      email: ['email', 'e-mail', 'mail', 'courriel'],
      specialite: ['specialite', 'spécialité', 'specialty', 'speciality'],
      dateNaissance: ['date_naissance', 'date de naissance', 'date of birth', 'dob', 'birth date', 'naissance'],
      carteIdentite: ['carte_identite', 'carte identite', "carte d'identité", 'id card', 'identity card', 'cin', 'cni'],
      telephone: ['telephone', 'téléphone', 'phone', 'tel', 'mobile', 'gsm'],
      ville: ['ville', 'city', 'town'],
      codePostal: ['code_postal', 'code postal', 'postal code', 'zip code', 'zip'],
      adresse: ['adresse', 'address', 'street', 'rue'],
      institution: ['institution', 'organization', 'organisation', 'company'],
      fonction: ['fonction', 'function', 'position', 'job title', 'title', 'poste'],
      notes: ['notes', 'note', 'comments', 'remarques'],
    };
    const mapping: Record<string, string> = {};
    hdrs.forEach(h => {
      const norm = h.toLowerCase().trim();
      for (const [field, variants] of Object.entries(mappings)) {
        if (variants.includes(norm)) { mapping[field] = h; break; }
      }
    });
    setColumnMapping(mapping);
    const vis: Record<string, boolean> = {};
    hdrs.forEach(h => { vis[h] = true; });
    setVisibleColumns(vis);
  };

  // ─── AI Analysis ────────────────────────────────────────────────────────────

  const buildParticipantsForAnalysis = () => {
    const labId = user?.laboratoireId || user?.laboratoire?.id;
    return parsedData.map(row => {
      const p: any = {};
      Object.entries(columnMapping).forEach(([field, col]) => { p[field] = row[col] || ''; });
      p.eventId = eventId;
      p.laboratoireId = labId;
      return p;
    });
  };

  const handleAnalyze = async () => {
    if (!columnMapping.nom || !columnMapping.prenom || !columnMapping.email) {
      toast.error('Please map at least Last Name, First Name, and Email before analyzing.');
      return;
    }
    const labId = user?.laboratoireId || user?.laboratoire?.id;
    setIsAnalyzing(true);
    setAnalysisResult(null);
    setDecisions({});
    setGlobalDecisions({});
    setEditedFixes({});
    try {
      const participants = buildParticipantsForAnalysis();
      const res = await axios.post(
        `${API_URL}/prises-en-charge/analyze-preview`,
        { participants, eventId, laboratoireId: labId },
        { withCredentials: true }
      );
      const result: AnalysisResult = res.data.data;
      setAnalysisResult(result);

      // Keep all suggestions pending so user explicitly accepts/rejects each decision.
      const init: Record<number, Record<number, 'accepted' | 'rejected' | 'pending'>> = {};
      result.issues.forEach(row => {
        init[row.rowIndex] = {};
        row.issues.forEach((issue, i) => {
          init[row.rowIndex][i] = 'pending';
        });
      });
      setDecisions(init);

      // Auto-expand rows with high severity issues
      const expanded: Record<number, boolean> = {};
      result.issues.forEach(row => {
        if (row.issues.some(iss => iss.severity === 'high')) expanded[row.rowIndex] = true;
      });
      setExpandedRows(expanded);

      if (result.rowsWithIssues === 0) {
        toast.success('No issues found — data looks clean!');
      } else {
        toast.warning(`Found issues in ${result.rowsWithIssues} rows. Review below before importing.`);
      }

      setTimeout(() => {
        document.querySelector('[data-section="ai-review"]')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 200);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Analysis failed');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const setDecision = (rowIndex: number, issueIndex: number, decision: 'accepted' | 'rejected' | 'pending') => {
    setDecisions(prev => ({
      ...prev,
      [rowIndex]: { ...(prev[rowIndex] || {}), [issueIndex]: decision },
    }));
  };

  const inferLocalFixForIssue = (row: ParsedRow, issue: RowIssue): Record<string, string> | null => {
    if (issue.suggestedFix) return issue.suggestedFix;

    const nomCol = columnMapping.nom;
    const prenomCol = columnMapping.prenom;
    const emailCol = columnMapping.email;
    const dobCol = columnMapping.dateNaissance;

    const nom = nomCol ? String(row[nomCol] || '').trim() : '';
    const prenom = prenomCol ? String(row[prenomCol] || '').trim() : '';
    const email = emailCol ? String(row[emailCol] || '').trim() : '';
    const dob = dobCol ? String(row[dobCol] || '').trim() : '';
    const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
    const nameLike = (v: string) => /[a-zA-ZÀ-ÿ]/.test(v) && !isEmail(v);
    const isDate = (v: string) => /^(?:\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}|\d{4}[\/-]\d{1,2}[\/-]\d{1,2})$/.test(v);

    if (issue.type === 'email_in_name_field') {
      if (isEmail(nom) && email && nameLike(email)) return { nom: email, email: nom };
      if (isEmail(prenom) && email && nameLike(email)) return { prenom: email, email: prenom };
      if (isEmail(nom) && !email) return { nom: '', email: nom };
      if (isEmail(prenom) && !email) return { prenom: '', email: prenom };
    }

    if (issue.type === 'name_in_email_field') {
      if (!isEmail(email) && isEmail(nom)) return { nom: email, email: nom };
      if (!isEmail(email) && isEmail(prenom)) return { prenom: email, email: prenom };
      if (!isEmail(email) && !nom) return { nom: email, email: '' };
      if (!isEmail(email) && !prenom) return { prenom: email, email: '' };
    }

    if (issue.type === 'date_in_name_field') {
      if (isDate(nom) && dob && !isDate(dob)) return { nom: dob, dateNaissance: nom };
      if (isDate(prenom) && dob && !isDate(dob)) return { prenom: dob, dateNaissance: prenom };
      if (isDate(nom)) return { nom: '', dateNaissance: nom };
      if (isDate(prenom)) return { prenom: '', dateNaissance: prenom };
    }

    if (issue.type === 'date_in_email_field') {
      if (isDate(email)) {
        if (!dob || !isDate(dob)) return { email: '', dateNaissance: email };
        return { email: '' };
      }
    }

    const telephoneCol = columnMapping.telephone;
    const telephone = telephoneCol ? String(row[telephoneCol] || '').trim() : '';
    if (issue.type === 'phone_in_email_field') {
      if (!isEmail(email)) {
        if (!telephone) return { email: '', telephone: email };
        return { email: '' };
      }
    }

    return null;
  };

  const hasActionableFix = (row: ParsedRow, issue: RowIssue) => Boolean(inferLocalFixForIssue(row, issue));

  const getIssueActionText = (row: ParsedRow, issue: RowIssue): string | null => {
    const fix = inferLocalFixForIssue(row, issue);
    if (!fix) return issue.solutionText || null;

    const fields = Object.keys(fix);
    if (fields.includes('nom') && fields.includes('email')) return 'Swap Last Name ↔ Email';
    if (fields.includes('prenom') && fields.includes('email')) return 'Swap First Name ↔ Email';
    if (fields.includes('dateNaissance') && fields.includes('nom')) return 'Move date to Date of Birth';
    if (fields.includes('dateNaissance') && fields.includes('prenom')) return 'Move date to Date of Birth';
    if (fields.length === 1) {
      const [field] = fields;
      return `Set ${fieldLabels[field] || field} to suggested value`;
    }
    return 'Apply suggested correction';
  };

  const applySuggestedFixNow = (rowIndex: number, issue: RowIssue) => {
    const sourceRow = parsedData[rowIndex];
    if (!sourceRow) return;
    const effectiveFix = inferLocalFixForIssue(sourceRow, issue);
    if (!effectiveFix) return;

    setParsedData(prev => prev.map((row, i) => {
      if (i !== rowIndex) return row;
      const next = { ...row };
      Object.entries(effectiveFix).forEach(([field, value]) => {
        const col = columnMapping[field];
        if (col) next[col] = value;
      });
      return next;
    }));
  };

  const handleApplyIssue = (rowIndex: number, issueIndex: number, issue: RowIssue) => {
    setDecision(rowIndex, issueIndex, 'accepted');
    applySuggestedFixNow(rowIndex, issue);
  };

  const acceptBulkSuggestedFixes = (mode: 'all' | 'email-date') => {
    if (!analysisResult) return;

    const nextDecisions: Record<number, Record<number, 'accepted' | 'rejected' | 'pending'>> = { ...decisions };
    const allowedTypes = mode === 'email-date'
      ? new Set(['email_typo', 'date_format', 'date_inverted', 'date_possibly_inverted', 'invalid_birth_date'])
      : null;

    setParsedData(prev => prev.map((row, rowIndex) => {
      const rowAnalysis = analysisResult.issues.find(r => r.rowIndex === rowIndex);
      if (!rowAnalysis) return row;

      let nextRow = { ...row };
      if (!nextDecisions[rowIndex]) nextDecisions[rowIndex] = { ...(decisions[rowIndex] || {}) };

      rowAnalysis.issues.forEach((issue, issueIndex) => {
        const effectiveFix = inferLocalFixForIssue(nextRow as ParsedRow, issue);
        if (!effectiveFix) return;
        if (allowedTypes && !allowedTypes.has(issue.type)) return;

        nextDecisions[rowIndex][issueIndex] = 'accepted';
        Object.entries(effectiveFix).forEach(([field, value]) => {
          const col = columnMapping[field];
          if (col) nextRow[col] = value;
        });
      });

      return nextRow;
    }));

    setDecisions(nextDecisions);
    toast.success(mode === 'email-date' ? 'Email/Date fixes applied' : 'All suggested fixes applied');
  };

  const resetAllDecisions = () => {
    if (!analysisResult) return;
    const reset: Record<number, Record<number, 'accepted' | 'rejected' | 'pending'>> = {};
    analysisResult.issues.forEach(row => {
      reset[row.rowIndex] = {};
      row.issues.forEach((_, i) => { reset[row.rowIndex][i] = 'pending'; });
    });
    setDecisions(reset);
    toast.info('Decisions reset to pending');
  };

  const updateCellValue = (rowIndex: number, columnName: string, value: string) => {
    setParsedData(prev => prev.map((row, i) => (i === rowIndex ? { ...row, [columnName]: value } : row)));
  };

  const acceptAllInRow = (rowIndex: number, rowAnalysis: RowAnalysis) => {
    const d: Record<number, 'accepted' | 'rejected' | 'pending'> = {};
    rowAnalysis.issues.forEach((_, i) => { d[i] = 'accepted'; });
    setDecisions(prev => ({ ...prev, [rowIndex]: d }));
  };

  const rejectAllInRow = (rowIndex: number, rowAnalysis: RowAnalysis) => {
    const d: Record<number, 'accepted' | 'rejected' | 'pending'> = {};
    rowAnalysis.issues.forEach((_, i) => { d[i] = 'rejected'; });
    setDecisions(prev => ({ ...prev, [rowIndex]: d }));
  };

  /** Apply all accepted fixes to parsedData, mark batch-duplicate rows for removal */
  const applyDecisionsToData = (): { data: ParsedRow[]; removedRows: number[] } => {
    const workingData = parsedData.map(row => ({ ...row }));
    const removedRows: number[] = [];

    if (!analysisResult) return { data: workingData, removedRows };

    for (const rowAnalysis of analysisResult.issues) {
      const rowDecisions = decisions[rowAnalysis.rowIndex] || {};
      const row = workingData[rowAnalysis.rowIndex];
      if (!row) continue;

      rowAnalysis.issues.forEach((issue, issueIdx) => {
        const dec = rowDecisions[issueIdx];
        const effectiveFix = inferLocalFixForIssue(row, issue);
        if (dec === 'accepted' && effectiveFix) {
          // Apply the fix — map internal field names back to spreadsheet column names
          Object.entries(effectiveFix).forEach(([field, value]) => {
            const col = columnMapping[field];
            if (col) row[col] = value;
          });
        }
        // Mark batch duplicate rows for removal if accepted
        if (dec === 'accepted' && issue.type === 'batch_duplicate' && issue.duplicateOfRow !== undefined) {
          if (!removedRows.includes(rowAnalysis.rowIndex)) {
            removedRows.push(rowAnalysis.rowIndex);
          }
        }
      });
    }

    const finalData = workingData.filter((_, i) => !removedRows.includes(i));
    return { data: finalData, removedRows };
  };

  const applyGlobalIssueFix = (issue: GlobalIssue) => {
    if (!issue.solution || issue.solution.type !== 'swap_columns' || !issue.solution.columns || issue.solution.columns.length < 2) {
      return;
    }

    const [fieldA, fieldB] = issue.solution.columns;
    setColumnMapping(prev => ({
      ...prev,
      [fieldA]: prev[fieldB] || prev[fieldA],
      [fieldB]: prev[fieldA] || prev[fieldB],
    }));

    // Analysis depends on mapping; clear old issues so user confirms on fresh AI results.
    setAnalysisResult(null);
    setDecisions({});
    setGlobalDecisions({});
    setPreviewPage(1);
    toast.success('Suggestion accepted. Column mapping switched. Click Analyze again to refresh AI review.');
  };

  const setGlobalDecision = (issueIndex: number, decision: 'accepted' | 'rejected' | 'pending') => {
    setGlobalDecisions(prev => ({ ...prev, [issueIndex]: decision }));
  };

  // ─── Validation & Import ────────────────────────────────────────────────────

  const validateData = (data: ParsedRow[]): boolean => {
    const errors: string[] = [];
    requiredFields.forEach(field => {
      if (!columnMapping[field]) errors.push(`Required field "${fieldLabels[field] || field}" is not mapped`);
    });
    if (errors.length > 0) { setValidationErrors(errors); return false; }

    const dataErrors: string[] = [];
    data.forEach((row, index) => {
      requiredFields.forEach(field => {
        const val = row[columnMapping[field]];
        if (!val || String(val).trim() === '') dataErrors.push(`Row ${index + 1}: Missing ${fieldLabels[field] || field}`);
      });
      const emailCol = columnMapping.email;
      const email = row[emailCol];
      const normEmail = email ? String(email).trim().toLowerCase().replace(/\s+/g, '') : '';
      if (normEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normEmail)) {
        dataErrors.push(`Row ${index + 1}: Invalid email format`);
      }
    });

    if (dataErrors.length > 0) {
      setValidationErrors(dataErrors.slice(0, 10));
      if (dataErrors.length > 10) setValidationErrors(prev => [...prev, `... and ${dataErrors.length - 10} more errors`]);
      return false;
    }
    setValidationErrors([]);
    return true;
  };

  const handleImport = async () => {
    const labId = user?.laboratoireId || user?.laboratoire?.id;
    if (!labId) { toast.error('Error: Laboratory not identified'); return; }
    if (!eventId) { toast.error('Error: No event selected'); return; }

    // Apply accepted AI fixes first
    const { data: fixedData, removedRows } = applyDecisionsToData();

    if (removedRows.length > 0) {
      toast.info(`${removedRows.length} duplicate row(s) from the file were removed.`);
    }

    if (!validateData(fixedData)) {
      toast.error('Please fix validation errors before importing');
      return;
    }

    setIsLoading(true);
    try {
      const transformedData = fixedData.map(row => {
        const participant: any = {};
        Object.entries(columnMapping).forEach(([field, col]) => { participant[field] = row[col]; });
        return { ...participant, laboratoireId: labId, eventId };
      });

      const response = await axios.post(
        `${API_URL}/prises-en-charge/import`,
        { participants: transformedData },
        { withCredentials: true }
      );

      if (response.data.success) {
        const { created, failed, failedDetails, duplicatesDeleted, normalizedFields, duplicatesDetails } = response.data.data;
        setImportResults({ created, failed, failedDetails, duplicatesDeleted, normalizedFields, duplicatesDetails });
        setShowResultsModal(true);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || error.response?.data?.error || 'Error importing participants');
    } finally {
      setIsLoading(false);
    }
  };

  const downloadTemplate = () => {
    const template = [
      ['nom', 'prenom', 'email', 'specialite', 'dateNaissance', 'carteIdentite', 'telephone'],
      ['Doe', 'John', 'john.doe@gmail.com', 'Cardiology', '15/06/1980', 'DZ12345678', '+213555000001'],
      ['Smith', 'Jane', 'jane.smith@yahoo.com', 'Neurology', '22/03/1975', 'DZ87654321', '+213555000002'],
    ];
    const ws = XLSX.utils.aoa_to_sheet(template);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Participants');
    XLSX.writeFile(wb, 'participant_import_template.xlsx');
    toast.success('Template downloaded');
  };

  // ─── Decision summary stats ─────────────────────────────────────────────────
  const decisionStats = (() => {
    if (!analysisResult) return null;
    let pending = 0, accepted = 0, rejected = 0;
    analysisResult.issues.forEach(row => {
      row.issues.forEach((_, i) => {
        const d = decisions[row.rowIndex]?.[i];
        if (!d || d === 'pending') pending++;
        else if (d === 'accepted') accepted++;
        else rejected++;
      });
    });
    return { pending, accepted, rejected };
  })();

  const totalIssues = analysisResult?.issues.reduce((s, r) => s + r.issues.length, 0) ?? 0;
  const globalIssues = analysisResult?.globalIssues || [];
  const allDecided = decisionStats ? decisionStats.pending === 0 : true;
  const reviewStats = decisionStats
    ? {
        total: totalIssues,
        accepted: decisionStats.accepted,
        rejected: decisionStats.rejected,
        pending: decisionStats.pending,
      }
    : null;

  const previewRows = parsedData.map((row, index) => ({ row, index }));
  const filteredPreviewRows = showOnlyIssues && analysisResult
    ? previewRows.filter(({ index }) => analysisResult.issues.some(r => r.rowIndex === index))
    : previewRows;
  const totalPreviewPages = Math.max(1, Math.ceil(filteredPreviewRows.length / previewPageSize));
  const safePreviewPage = Math.min(previewPage, totalPreviewPages);
  const previewStart = (safePreviewPage - 1) * previewPageSize;
  const previewPageRows = filteredPreviewRows.slice(previewStart, previewStart + previewPageSize);

  // ─── Render ─────────────────────────────────────────────────────────────────

  return (
    <AppLayout
      title="Import Participants"
      subtitle="Upload CSV or Excel files with participant lists"
      layoutVariant="laboratory-dashboard"
    >
      <div className="container mx-auto p-6 max-w-6xl">
        {/* Header Actions */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate(-1)}
            style={{ display:'flex',alignItems:'center',gap:'6px',padding:'8px 14px',borderRadius:'10px',border:'1px solid rgba(8,145,178,0.25)',background:'rgba(8,145,178,0.06)',color:'#0e7490',fontSize:'13px',fontWeight:600,cursor:'pointer' }}
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
          <button
            onClick={downloadTemplate}
            style={{ display:'flex',alignItems:'center',gap:'6px',padding:'8px 14px',borderRadius:'10px',border:'1px solid rgba(8,145,178,0.25)',background:'white',color:'#0e7490',fontSize:'13px',fontWeight:600,cursor:'pointer' }}
          >
            <Download className="h-4 w-4" /> Download Template
          </button>
        </div>

        {/* ── Step 1: Upload ── */}
        <Card className="mb-6" style={{ background:'white',border:'1px solid rgba(8,145,178,0.15)',borderRadius:'16px',boxShadow:'0 2px 16px rgba(8,145,178,0.08)' }}>
          <CardHeader>
            <CardTitle style={{ color:'#0e7490' }}>
              <span style={{ display:'inline-flex',alignItems:'center',gap:'8px' }}>
                <span style={{ width:24,height:24,borderRadius:'50%',background:'linear-gradient(135deg,#0891b2,#0e7490)',color:'white',display:'inline-flex',alignItems:'center',justifyContent:'center',fontSize:'12px',fontWeight:700 }}>1</span>
                Upload File
              </span>
            </CardTitle>
            <CardDescription style={{ color:'#475569' }}>
              Supported formats: CSV, XLSX, XLS. Headers must be in the first row.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div style={{ border:'2px dashed rgba(8,145,178,0.3)',borderRadius:'12px',padding:'32px',textAlign:'center',background:'rgba(8,145,178,0.02)' }}>
              <input type="file" id="file-upload" accept=".csv,.xlsx,.xls" onChange={handleFileSelect} className="hidden" />
              <label htmlFor="file-upload" style={{ cursor:'pointer' }}>
                <div style={{ display:'flex',flexDirection:'column',alignItems:'center',gap:'8px' }}>
                  {file ? (
                    <>
                      <FileSpreadsheet style={{ width:48,height:48,color:'#059669' }} />
                      <p style={{ fontSize:'14px',fontWeight:600,color:'#0f172a' }}>{file.name}</p>
                      <p style={{ fontSize:'12px',color:'#64748b' }}>{(file.size / 1024).toFixed(2)} KB — {parsedData.length} rows loaded</p>
                    </>
                  ) : (
                    <>
                      <Upload style={{ width:48,height:48,color:'#94a3b8' }} />
                      <p style={{ fontSize:'14px',fontWeight:600,color:'#0f172a' }}>Click to upload or drag and drop</p>
                      <p style={{ fontSize:'12px',color:'#64748b' }}>CSV, XLSX, or XLS (max 10 MB)</p>
                    </>
                  )}
                </div>
              </label>
            </div>
            {isParsing && (
              <div style={{ marginTop:'12px',textAlign:'center',fontSize:'13px',color:'#64748b',display:'flex',alignItems:'center',justifyContent:'center',gap:'8px' }}>
                <RefreshCw style={{ width:14,height:14,animation:'spin 1s linear infinite' }} /> Parsing file...
              </div>
            )}
          </CardContent>
        </Card>

        {parsedData.length > 0 && (
          <>
            {/* ── Step 2: Column Mapping ── */}
            <Card className="mb-6" data-section="column-mapping" style={{ background:'white',border:'1px solid rgba(8,145,178,0.15)',borderRadius:'16px',boxShadow:'0 2px 16px rgba(8,145,178,0.08)' }}>
              <CardHeader>
                <CardTitle style={{ color:'#0e7490' }}>
                  <span style={{ display:'inline-flex',alignItems:'center',gap:'8px' }}>
                    <span style={{ width:24,height:24,borderRadius:'50%',background:'linear-gradient(135deg,#0891b2,#0e7490)',color:'white',display:'inline-flex',alignItems:'center',justifyContent:'center',fontSize:'12px',fontWeight:700 }}>2</span>
                    Column Mapping
                  </span>
                </CardTitle>
                <CardDescription style={{ color:'#475569' }}>
                  Map file columns to required fields. Auto-detected mappings shown below.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {/* Column Visibility */}
                <div style={{ marginBottom:'24px',padding:'16px',background:'rgba(8,145,178,0.04)',border:'1px solid rgba(8,145,178,0.12)',borderRadius:'10px' }}>
                  <h4 style={{ fontSize:'13px',fontWeight:600,color:'#0e7490',marginBottom:'8px',display:'flex',alignItems:'center',gap:'6px' }}>
                    <FileSpreadsheet style={{ width:14,height:14 }} /> Column Visibility
                  </h4>
                  <div style={{ display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))',gap:'8px' }}>
                    {headers.map(h => (
                      <label key={h} style={{ display:'flex',alignItems:'center',gap:'8px',cursor:'pointer',fontSize:'13px',color:'#334155' }}>
                        <input
                          type="checkbox"
                          checked={visibleColumns[h] ?? true}
                          onChange={e => setVisibleColumns({ ...visibleColumns, [h]: e.target.checked })}
                          style={{ accentColor:'#0891b2' }}
                        />
                        <span style={{ overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap' }} title={h}>{h}</span>
                      </label>
                    ))}
                  </div>
                  <div style={{ marginTop:'10px',display:'flex',gap:'8px' }}>
                    <button onClick={() => { const v: Record<string,boolean>={}; headers.forEach(h=>v[h]=true); setVisibleColumns(v); }} style={{ fontSize:'12px',padding:'4px 10px',border:'1px solid rgba(8,145,178,0.25)',borderRadius:'6px',background:'white',color:'#0e7490',cursor:'pointer' }}>Select All</button>
                    <button onClick={() => { const v: Record<string,boolean>={}; headers.forEach(h=>v[h]=false); setVisibleColumns(v); }} style={{ fontSize:'12px',padding:'4px 10px',border:'1px solid rgba(8,145,178,0.25)',borderRadius:'6px',background:'white',color:'#0e7490',cursor:'pointer' }}>Deselect All</button>
                  </div>
                </div>

                {/* Required Fields */}
                <div style={{ marginBottom:'16px' }}>
                  <h4 style={{ fontSize:'13px',fontWeight:600,color:'#0f172a',marginBottom:'10px' }}>Required Fields</h4>
                  <div style={{ display:'flex',flexDirection:'column',gap:'10px' }}>
                    {requiredFields.map(field => (
                      <div key={field} style={{ display:'flex',alignItems:'center',gap:'12px' }}>
                        <label style={{ width:'120px',fontSize:'13px',fontWeight:500,color:'#0e7490',flexShrink:0 }}>
                          {fieldLabels[field]} <span style={{ color:'#dc2626' }}>*</span>
                        </label>
                        <select
                          value={columnMapping[field] || ''}
                          onChange={e => setColumnMapping({ ...columnMapping, [field]: e.target.value })}
                          style={{ flex:1,padding:'7px 10px',border:'1px solid rgba(8,145,178,0.3)',borderRadius:'8px',fontSize:'13px',color:'#0f172a',background:'white' }}
                        >
                          <option value="">-- Select column --</option>
                          {headers.filter(h => visibleColumns[h] ?? true).map(h => <option key={h} value={h}>{h}</option>)}
                        </select>
                        {columnMapping[field] && <Check style={{ width:16,height:16,color:'#059669',flexShrink:0 }} />}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Optional Fields */}
                <div style={{ borderTop:'1px solid rgba(8,145,178,0.1)',paddingTop:'16px' }}>
                  <h4 style={{ fontSize:'13px',fontWeight:600,color:'#64748b',marginBottom:'10px' }}>Optional Fields</h4>
                  <div style={{ display:'flex',flexDirection:'column',gap:'10px' }}>
                    {optionalFields.map(field => (
                      <div key={field} style={{ display:'flex',alignItems:'center',gap:'12px' }}>
                        <label style={{ width:'120px',fontSize:'13px',fontWeight:500,color:'#475569',flexShrink:0 }}>{fieldLabels[field]}</label>
                        <select
                          value={columnMapping[field] || ''}
                          onChange={e => setColumnMapping({ ...columnMapping, [field]: e.target.value })}
                          style={{ flex:1,padding:'7px 10px',border:'1px solid rgba(8,145,178,0.2)',borderRadius:'8px',fontSize:'13px',color:'#0f172a',background:'white' }}
                        >
                          <option value="">-- Select column --</option>
                          {headers.filter(h => visibleColumns[h] ?? true).map(h => <option key={h} value={h}>{h}</option>)}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* ── Step 3: AI Analysis (compact) ── */}
            <Card className="mb-6" style={{ background:'white',border:'1px solid rgba(8,145,178,0.18)',borderRadius:'16px',boxShadow:'0 2px 16px rgba(8,145,178,0.10)' }}>
              <CardHeader>
                <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:'12px' }}>
                  <div>
                    <CardTitle style={{ color:'#0e7490' }}>
                      <span style={{ display:'inline-flex',alignItems:'center',gap:'8px' }}>
                        <span style={{ width:24,height:24,borderRadius:'50%',background:'linear-gradient(135deg,#7c3aed,#4f46e5)',color:'white',display:'inline-flex',alignItems:'center',justifyContent:'center',fontSize:'12px',fontWeight:700 }}>3</span>
                        AI Analysis
                        <span style={{ fontSize:'11px',fontWeight:600,padding:'2px 8px',borderRadius:'20px',background:'rgba(124,58,237,0.1)',color:'#7c3aed',border:'1px solid rgba(124,58,237,0.2)' }}>Smart</span>
                      </span>
                    </CardTitle>
                    <CardDescription style={{ color:'#475569',marginTop:'4px' }}>
                      Run AI then review and correct directly inside Data Preview.
                    </CardDescription>
                  </div>
                  <button
                    onClick={handleAnalyze}
                    disabled={isAnalyzing}
                    style={{
                      display:'flex',alignItems:'center',gap:'8px',padding:'10px 20px',
                      borderRadius:'10px',border:'none',cursor:isAnalyzing?'not-allowed':'pointer',
                      background:isAnalyzing?'rgba(124,58,237,0.5)':'linear-gradient(135deg,#7c3aed,#4f46e5)',
                      color:'white',fontSize:'13px',fontWeight:600,boxShadow:'0 2px 10px rgba(124,58,237,0.3)',
                    }}
                  >
                    {isAnalyzing
                      ? <><RefreshCw style={{ width:14,height:14,animation:'spin 1s linear infinite' }} /> Analyzing...</>
                      : <><Sparkles style={{ width:14,height:14 }} /> Analyze {parsedData.length} Rows</>}
                  </button>
                </div>
              </CardHeader>

              {analysisResult && (
                <CardContent>
                  <div style={{ display:'grid',gridTemplateColumns:'repeat(4,minmax(0,1fr))',gap:'10px',marginBottom:'14px' }}>
                    {[
                      { label:'Rows reviewed', value: analysisResult.totalRows, color:'#0e7490', bg:'rgba(8,145,178,0.08)' },
                      { label:'Rows with issues', value: analysisResult.rowsWithIssues, color:'#b45309', bg:'rgba(245,158,11,0.08)' },
                      { label:'Accepted', value: reviewStats?.accepted ?? 0, color:'#047857', bg:'rgba(16,185,129,0.08)' },
                      { label:'Pending', value: reviewStats?.pending ?? 0, color:'#7c3aed', bg:'rgba(124,58,237,0.08)' },
                    ].map(card => (
                      <div key={card.label} style={{ padding:'12px 14px',borderRadius:'14px',border:'1px solid rgba(148,163,184,0.16)',background:`linear-gradient(180deg, ${card.bg} 0%, rgba(255,255,255,0.96) 100%)`,boxShadow:'0 1px 8px rgba(15,23,42,0.04)' }}>
                        <div style={{ fontSize:'11px',fontWeight:700,letterSpacing:'0.04em',textTransform:'uppercase',color:'#64748b' }}>{card.label}</div>
                        <div style={{ marginTop:'6px',fontSize:'24px',fontWeight:800,lineHeight:1,color:card.color }}>{card.value}</div>
                      </div>
                    ))}
                  </div>

                  <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',gap:'10px',flexWrap:'wrap',padding:'12px 14px',marginBottom:'14px',borderRadius:'14px',border:'1px solid rgba(148,163,184,0.16)',background:'linear-gradient(180deg, rgba(248,250,252,0.98) 0%, rgba(255,255,255,1) 100%)' }}>
                    <div style={{ display:'flex',alignItems:'center',gap:'8px',flexWrap:'wrap' }}>
                      <button
                        onClick={() => acceptBulkSuggestedFixes('email-date')}
                        style={{ fontSize:'12px',padding:'8px 12px',borderRadius:'999px',border:'1px solid rgba(16,185,129,0.28)',background:'rgba(16,185,129,0.07)',color:'#047857',cursor:'pointer',fontWeight:700 }}
                      >
                        Apply email/date fixes
                      </button>
                      <button
                        onClick={() => acceptBulkSuggestedFixes('all')}
                        style={{ fontSize:'12px',padding:'8px 12px',borderRadius:'999px',border:'1px solid rgba(16,185,129,0.28)',background:'rgba(16,185,129,0.07)',color:'#047857',cursor:'pointer',fontWeight:700 }}
                      >
                        Apply all suggested fixes
                      </button>
                      <button
                        onClick={resetAllDecisions}
                        style={{ fontSize:'12px',padding:'8px 12px',borderRadius:'999px',border:'1px solid rgba(100,116,139,0.22)',background:'rgba(100,116,139,0.05)',color:'#475569',cursor:'pointer',fontWeight:700 }}
                      >
                        Reset decisions
                      </button>
                    </div>
                    <div style={{ fontSize:'12px',color:'#64748b',fontWeight:600 }}>
                      Review and confirm AI suggestions before importing.
                    </div>
                  </div>

                  <div style={{ display:'flex',alignItems:'center',gap:'8px',flexWrap:'wrap',marginBottom:'10px' }}>
                  </div>

                  <div style={{ display:'flex',alignItems:'center',gap:'12px',padding:'12px 16px',borderRadius:'10px',flexWrap:'wrap',
                    background: analysisResult.rowsWithIssues === 0 ? 'rgba(16,185,129,0.08)' : 'rgba(234,179,8,0.08)',
                    border: analysisResult.rowsWithIssues === 0 ? '1px solid rgba(16,185,129,0.25)' : '1px solid rgba(234,179,8,0.25)',
                  }}>
                    {analysisResult.rowsWithIssues === 0 ? (
                      <><CheckCircle2 style={{ width:18,height:18,color:'#059669',flexShrink:0 }} />
                      <span style={{ fontSize:'14px',fontWeight:600,color:'#047857' }}>All rows are clean.</span></>
                    ) : (
                      <><AlertTriangle style={{ width:18,height:18,color:'#b45309',flexShrink:0 }} />
                      <span style={{ fontSize:'14px',fontWeight:600,color:'#92400e' }}>
                        {analysisResult.rowsWithIssues}/{analysisResult.totalRows} rows with issues ({totalIssues} issues).
                      </span></>
                    )}
                  </div>

                  {globalIssues.length > 0 && (
                    <div style={{ marginTop:'12px',display:'flex',flexDirection:'column',gap:'8px' }}>
                      {globalIssues.map((issue, idx) => {
                        const canApply = issue.solution?.type === 'swap_columns' && Array.isArray(issue.solution.columns) && issue.solution.columns.length >= 2;
                        const globalDecision = globalDecisions[idx] || 'pending';
                        return (
                          <div key={idx} style={{ padding:'14px 16px',borderRadius:'14px',border:'1px solid rgba(234,179,8,0.25)',background: globalDecision === 'rejected' ? 'linear-gradient(180deg, rgba(248,250,252,0.96) 0%, rgba(255,255,255,1) 100%)' : 'linear-gradient(180deg, rgba(255,251,235,0.95) 0%, rgba(255,255,255,1) 100%)',boxShadow:'0 1px 8px rgba(15,23,42,0.04)' }}>
                            <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',gap:'10px',flexWrap:'wrap' }}>
                              <div style={{ display:'flex',alignItems:'center',gap:'8px',flexWrap:'wrap' }}>
                                <span style={{ width:'10px',height:'10px',borderRadius:'999px',background:'#f59e0b',display:'inline-block' }} />
                                <div style={{ fontSize:'13px',fontWeight:800,color:'#92400e' }}>{issue.problem}</div>
                              </div>
                              {issue.confidence > 0 && (
                                <span style={{ fontSize:'11px',fontWeight:700,padding:'4px 8px',borderRadius:'999px',background:'rgba(245,158,11,0.12)',color:'#b45309' }}>
                                  {Math.round(issue.confidence * 100)}% confidence
                                </span>
                              )}
                            </div>
                            {issue.solutionText && <div style={{ marginTop:'8px',fontSize:'12px',color:'#475569',lineHeight:1.5 }}><strong style={{ color:'#334155' }}>Suggested action:</strong> {issue.solutionText}</div>}
                            {canApply && (
                              <div style={{ marginTop:'10px',display:'flex',alignItems:'center',gap:'8px',flexWrap:'wrap' }}>
                                <button
                                  onClick={() => {
                                    setGlobalDecision(idx, 'accepted');
                                    applyGlobalIssueFix(issue);
                                  }}
                                  style={{ display:'inline-flex',alignItems:'center',gap:'6px',padding:'8px 12px',borderRadius:'999px',border:'1px solid rgba(16,185,129,0.28)',background:globalDecision==='accepted'?'rgba(16,185,129,0.16)':'rgba(16,185,129,0.08)',color:'#047857',fontSize:'12px',fontWeight:700,cursor:'pointer' }}
                                >
                                  <Check style={{ width:12,height:12 }} /> {globalDecision === 'accepted' ? 'Accepted' : 'Accept suggestion'}
                                </button>
                                <button
                                  onClick={() => setGlobalDecision(idx, globalDecision === 'rejected' ? 'pending' : 'rejected')}
                                  style={{ display:'inline-flex',alignItems:'center',gap:'6px',padding:'8px 12px',borderRadius:'999px',border:'1px solid rgba(100,116,139,0.20)',background:globalDecision==='rejected'?'rgba(100,116,139,0.14)':'rgba(100,116,139,0.05)',color:'#475569',fontSize:'12px',fontWeight:700,cursor:'pointer' }}
                                >
                                  <X style={{ width:12,height:12 }} /> {globalDecision === 'rejected' ? 'Rejected' : 'Reject'}
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              )}
            </Card>

            {/* Validation Errors */}
            {validationErrors.length > 0 && (
              <Card className="mb-6" style={{ background:'#fef2f2',border:'1px solid rgba(239,68,68,0.25)',borderRadius:'16px' }}>
                <CardHeader>
                  <CardTitle style={{ color:'#dc2626',display:'flex',alignItems:'center',gap:'8px' }}>
                    <AlertCircle style={{ width:18,height:18 }} /> Validation Errors
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul style={{ listStyle:'none',padding:0,margin:0,display:'flex',flexDirection:'column',gap:'4px' }}>
                    {validationErrors.map((err, i) => (
                      <li key={i} style={{ fontSize:'13px',color:'#dc2626' }}>• {err}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* ── Step 4: Smart Data Preview ── */}
            <Card className="mb-6" style={{ background:'white',border:'1px solid rgba(8,145,178,0.15)',borderRadius:'16px',boxShadow:'0 2px 16px rgba(8,145,178,0.08)' }}>
              <CardHeader>
                <CardTitle style={{ color:'#0e7490' }}>
                  <span style={{ display:'inline-flex',alignItems:'center',gap:'8px' }}>
                    <span style={{ width:24,height:24,borderRadius:'50%',background:'linear-gradient(135deg,#0891b2,#0e7490)',color:'white',display:'inline-flex',alignItems:'center',justifyContent:'center',fontSize:'12px',fontWeight:700 }}>4</span>
                    Smart Data Preview
                    {analysisResult && analysisResult.rowsWithIssues > 0 && (
                      <span style={{ fontSize:'11px',fontWeight:600,padding:'2px 8px',borderRadius:'20px',background:'rgba(234,179,8,0.1)',color:'#b45309',border:'1px solid rgba(234,179,8,0.2)' }}>
                        {analysisResult.rowsWithIssues} rows with issues
                      </span>
                    )}
                  </span>
                </CardTitle>
                <CardDescription style={{ color:'#475569' }}>
                  Colored cells = AI-detected issue. Click the badge in the Issues column to review and apply corrections inline.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {/* Column Swap Banner — show here in Step 4 so user sees it while reviewing cells */}
                {globalIssues.filter(g => g.solution?.type === 'swap_columns').map((issue, gIdx) => {
                  const globalIdx = globalIssues.indexOf(issue);
                  const gDec = globalDecisions[globalIdx] || 'pending';
                  if (gDec === 'rejected') return null;
                  const cols = issue.solution?.columns || [];
                  return (
                    <div key={gIdx} style={{ marginBottom:'14px',padding:'12px 16px',borderRadius:'12px',border:'2px solid rgba(234,179,8,0.45)',background:'linear-gradient(135deg,rgba(255,251,235,0.98),rgba(255,255,255,0.98))',display:'flex',alignItems:'flex-start',gap:'12px',boxShadow:'0 2px 8px rgba(234,179,8,0.12)' }}>
                      <AlertTriangle style={{ width:20,height:20,color:'#b45309',flexShrink:0,marginTop:2 }} />
                      <div style={{ flex:1 }}>
                        <div style={{ fontWeight:800,color:'#92400e',fontSize:'13px',marginBottom:'2px' }}>Column Structure Issue Detected</div>
                        <div style={{ fontSize:'12px',color:'#78350f',marginBottom:'8px' }}>{issue.problem}</div>
                        {gDec === 'accepted' ? (
                          <span style={{ fontSize:'12px',fontWeight:700,color:'#047857' }}>✓ Swap applied — click Analyze again to refresh</span>
                        ) : (
                          <div style={{ display:'flex',gap:'8px',flexWrap:'wrap' }}>
                            <button
                              onClick={() => { setGlobalDecision(globalIdx, 'accepted'); applyGlobalIssueFix(issue); }}
                              style={{ fontSize:'12px',padding:'6px 14px',borderRadius:'8px',border:'1px solid rgba(16,185,129,0.3)',background:'rgba(16,185,129,0.1)',color:'#047857',cursor:'pointer',fontWeight:700 }}
                            >Fix: Swap {cols.map(c => fieldLabels[c] || c).join(' ↔ ')}</button>
                            <button
                              onClick={() => setGlobalDecision(globalIdx, 'rejected')}
                              style={{ fontSize:'12px',padding:'6px 14px',borderRadius:'8px',border:'1px solid rgba(100,116,139,0.2)',background:'rgba(100,116,139,0.06)',color:'#64748b',cursor:'pointer',fontWeight:700 }}
                            >Dismiss</button>
                          </div>
                        )}
                      </div>
                      <span style={{ fontSize:'11px',fontWeight:700,padding:'3px 8px',borderRadius:'999px',background:'rgba(234,179,8,0.15)',color:'#b45309',flexShrink:0 }}>
                        {Math.round(issue.confidence * 100)}% confidence
                      </span>
                    </div>
                  );
                })}

                {/* Controls */}
                <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',gap:'10px',flexWrap:'wrap',marginBottom:'12px' }}>
                  <div style={{ display:'flex',alignItems:'center',gap:'10px',flexWrap:'wrap',padding:'10px 12px',border:'1px solid rgba(148,163,184,0.15)',borderRadius:'12px',background:'rgba(248,250,252,0.85)' }}>
                    <label style={{ fontSize:'12px',color:'#475569' }}>Rows per page</label>
                    <select
                      value={previewPageSize}
                      onChange={(e) => { setPreviewPageSize(Number(e.target.value)); setPreviewPage(1); }}
                      style={{ padding:'5px 8px',border:'1px solid rgba(8,145,178,0.25)',borderRadius:'6px',fontSize:'12px',background:'white' }}
                    >
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                    </select>
                    <label style={{ display:'inline-flex',alignItems:'center',gap:'6px',fontSize:'12px',color:'#334155',cursor:'pointer' }}>
                      <input type="checkbox" checked={showOnlyIssues} onChange={(e) => { setShowOnlyIssues(e.target.checked); setPreviewPage(1); }} style={{ accentColor:'#0891b2' }} />
                      Only rows with issues
                    </label>
                  </div>
                  <div style={{ display:'flex',alignItems:'center',gap:'8px',fontSize:'12px',color:'#64748b',padding:'10px 12px',border:'1px solid rgba(148,163,184,0.15)',borderRadius:'12px',background:'rgba(248,250,252,0.85)' }}>
                    <span>Showing {filteredPreviewRows.length === 0 ? 0 : previewStart + 1}–{Math.min(previewStart + previewPageSize, filteredPreviewRows.length)} of {filteredPreviewRows.length}</span>
                    <button onClick={() => setPreviewPage(p => Math.max(1, p - 1))} disabled={safePreviewPage <= 1} style={{ padding:'4px 8px',border:'1px solid rgba(8,145,178,0.25)',borderRadius:'6px',background:'white',cursor:safePreviewPage<=1?'not-allowed':'pointer',opacity:safePreviewPage<=1?0.5:1 }}>Prev</button>
                    <span>Page {safePreviewPage}/{totalPreviewPages}</span>
                    <button onClick={() => setPreviewPage(p => Math.min(totalPreviewPages, p + 1))} disabled={safePreviewPage >= totalPreviewPages} style={{ padding:'4px 8px',border:'1px solid rgba(8,145,178,0.25)',borderRadius:'6px',background:'white',cursor:safePreviewPage>=totalPreviewPages?'not-allowed':'pointer',opacity:safePreviewPage>=totalPreviewPages?0.5:1 }}>Next</button>
                  </div>
                </div>

                <div style={{ overflowX:'auto',border:'1px solid rgba(8,145,178,0.12)',borderRadius:'14px',background:'linear-gradient(180deg, rgba(248,253,255,0.9) 0%, rgba(255,255,255,1) 100%)',boxShadow:'inset 0 1px 0 rgba(255,255,255,0.8)' }}>
                  <table style={{ width:'100%',fontSize:'13px',borderCollapse:'collapse' }}>
                    <thead>
                      <tr style={{ background:'linear-gradient(180deg, rgba(8,145,178,0.10) 0%, rgba(8,145,178,0.06) 100%)',borderBottom:'2px solid rgba(8,145,178,0.14)' }}>
                        <th style={{ padding:'10px 10px',textAlign:'center',fontWeight:700,color:'#0e7490',fontSize:'11px',width:'36px',whiteSpace:'nowrap' }}>#</th>
                        <th style={{ padding:'10px 8px',textAlign:'center',fontWeight:700,color:'#7c3aed',fontSize:'11px',width:'58px',whiteSpace:'nowrap' }}>Issues</th>
                        {Object.entries(columnMapping)
                          .filter(([_, col]) => visibleColumns[col] ?? true)
                          .map(([field]) => (
                            <th key={field} style={{ padding:'10px 10px',textAlign:'left',fontWeight:700,color:'#0e7490',letterSpacing:'0.02em',textTransform:'uppercase',fontSize:'11px',whiteSpace:'nowrap' }}>
                              {fieldLabels[field] || field}
                              {requiredFields.includes(field) && <span style={{ color:'#dc2626',marginLeft:'3px' }}>*</span>}
                            </th>
                          ))}
                      </tr>
                    </thead>
                    <tbody>
                      {previewPageRows.flatMap(({ row, index }) => {
                        const rowAnalysis = analysisResult?.issues.find(r => r.rowIndex === index);
                        const hasPending = rowAnalysis?.issues.some((_,ii) => !decisions[index]?.[ii] || decisions[index]?.[ii]==='pending');
                        const allResolved = rowAnalysis && !hasPending;
                        const isExpanded = !!expandedRows[index];
                        const visibleCols = Object.entries(columnMapping).filter(([_, col]) => visibleColumns[col] ?? true);

                        // Map which fields have issues and their max severity
                        const fieldsWithIssues: Record<string, string> = {};
                        rowAnalysis?.issues.forEach(iss => {
                          iss.field.forEach(f => {
                            const cur = fieldsWithIssues[f];
                            if (!cur || iss.severity === 'high' || (iss.severity === 'medium' && cur === 'low')) {
                              fieldsWithIssues[f] = iss.severity;
                            }
                          });
                        });

                        const cellBorderColor = (field: string) => {
                          const s = fieldsWithIssues[field];
                          if (!s) return '1px solid rgba(148,163,184,0.25)';
                          if (s === 'high') return '1.5px solid rgba(239,68,68,0.55)';
                          if (s === 'medium') return '1.5px solid rgba(234,179,8,0.55)';
                          return '1.5px solid rgba(8,145,178,0.45)';
                        };
                        const cellBgColor = (field: string) => {
                          const s = fieldsWithIssues[field];
                          if (!s) return 'rgba(255,255,255,0.95)';
                          if (s === 'high') return 'rgba(254,242,242,0.65)';
                          if (s === 'medium') return 'rgba(255,251,235,0.65)';
                          return 'rgba(236,254,255,0.65)';
                        };

                        const rowBg = rowAnalysis
                          ? allResolved ? 'rgba(240,253,244,0.55)' : 'rgba(255,251,235,0.4)'
                          : index % 2 === 0 ? 'rgba(248,250,252,0.9)' : 'rgba(255,255,255,1)';

                        const hasHigh = rowAnalysis?.issues.some(iss => iss.severity === 'high');

                        const dataRow = (
                          <tr key={index} style={{ borderBottom: isExpanded ? '1px solid rgba(8,145,178,0.08)' : '1px solid rgba(8,145,178,0.08)', background: rowBg }}>
                            <td style={{ padding:'8px 10px',color:'#94a3b8',fontWeight:600,textAlign:'center',fontSize:'12px',verticalAlign:'middle' }}>{index + 1}</td>
                            <td style={{ padding:'6px 8px',textAlign:'center',verticalAlign:'middle' }}>
                              {rowAnalysis ? (
                                <button
                                  onClick={() => setExpandedRows(prev => ({ ...prev, [index]: !prev[index] }))}
                                  style={{
                                    display:'inline-flex',alignItems:'center',gap:'3px',
                                    padding:'4px 7px',borderRadius:'20px',border:'none',cursor:'pointer',
                                    fontSize:'11px',fontWeight:700,lineHeight:1,
                                    background: allResolved ? 'rgba(16,185,129,0.13)' : hasHigh ? 'rgba(239,68,68,0.1)' : 'rgba(234,179,8,0.13)',
                                    color: allResolved ? '#047857' : hasHigh ? '#dc2626' : '#b45309',
                                    boxShadow: isExpanded ? 'inset 0 1px 2px rgba(0,0,0,0.08)' : 'none',
                                  }}
                                  title={`${rowAnalysis.issues.length} issue(s) — click to ${isExpanded ? 'collapse' : 'expand'}`}
                                >
                                  {allResolved ? '✓' : `⚠ ${rowAnalysis.issues.length}`}
                                </button>
                              ) : (
                                <span style={{ fontSize:'12px',color:'#86efac' }}>✓</span>
                              )}
                            </td>
                            {visibleCols.map(([field, col]) => (
                              <td key={field} style={{ padding:'5px 6px',verticalAlign:'middle' }}>
                                <input
                                  value={row[col] || ''}
                                  onChange={(e) => updateCellValue(index, col, e.target.value)}
                                  style={{
                                    width:'100%',minWidth:'80px',padding:'6px 8px',
                                    border: cellBorderColor(field),
                                    borderRadius:'7px',fontSize:'12px',
                                    background: cellBgColor(field),
                                    color:'#0f172a',outline:'none',
                                  }}
                                />
                              </td>
                            ))}
                          </tr>
                        );

                        if (!isExpanded || !rowAnalysis) return [dataRow];

                        const expandRow = (
                          <tr key={`x-${index}`} style={{ background:'rgba(248,250,255,0.97)',borderBottom:'2px solid rgba(8,145,178,0.12)' }}>
                            <td colSpan={visibleCols.length + 2} style={{ padding:'0' }}>
                              <div style={{ padding:'12px 16px 14px',borderTop:'1px solid rgba(8,145,178,0.1)' }}>
                                {/* Panel header */}
                                <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'10px',flexWrap:'wrap',gap:'8px' }}>
                                  <span style={{ fontSize:'12px',fontWeight:700,color:'#334155',display:'flex',alignItems:'center',gap:'6px' }}>
                                    <span style={{ width:6,height:6,borderRadius:'999px',background:'#7c3aed',display:'inline-block' }} />
                                    Row {index + 1} — {rowAnalysis.issues.length} issue{rowAnalysis.issues.length > 1 ? 's' : ''}
                                  </span>
                                  <div style={{ display:'flex',gap:'6px' }}>
                                    <button
                                      onClick={() => {
                                        rowAnalysis.issues.forEach((iss, issIdx) => {
                                          const inferredFix = inferLocalFixForIssue(row, iss);
                                          const userEdits = editedFixes[index]?.[issIdx];
                                          const finalFix = (inferredFix || userEdits) ? { ...(inferredFix || {}), ...(userEdits || {}) } : null;
                                          if (!finalFix) return;
                                          setDecision(index, issIdx, 'accepted');
                                          setParsedData(prev => prev.map((r, ri) => {
                                            if (ri !== index) return r;
                                            const next = { ...r };
                                            Object.entries(finalFix).forEach(([field, value]) => { const col = columnMapping[field]; if (col) next[col] = value; });
                                            return next;
                                          }));
                                        });
                                      }}
                                      style={{ fontSize:'11px',padding:'5px 11px',borderRadius:'999px',border:'1px solid rgba(16,185,129,0.3)',background:'rgba(16,185,129,0.08)',color:'#047857',cursor:'pointer',fontWeight:700 }}
                                    >Apply all fixes</button>
                                    <button
                                      onClick={() => rejectAllInRow(index, rowAnalysis)}
                                      style={{ fontSize:'11px',padding:'5px 11px',borderRadius:'999px',border:'1px solid rgba(100,116,139,0.2)',background:'rgba(100,116,139,0.06)',color:'#64748b',cursor:'pointer',fontWeight:700 }}
                                    >Ignore all</button>
                                  </div>
                                </div>
                                {/* Issue list */}
                                <div style={{ display:'flex',flexDirection:'column',gap:'6px' }}>
                                  {rowAnalysis.issues.map((issue, issIdx) => {
                                    const dec = decisions[index]?.[issIdx] || 'pending';
                                    const canApply = hasActionableFix(row, issue);
                                    const actionText = getIssueActionText(row, issue) || 'Apply fix';
                                    const sev = SEVERITY_STYLE[issue.severity];
                                    return (
                                      <div key={issIdx} style={{
                                        display:'flex',alignItems:'flex-start',gap:'10px',flexWrap:'wrap',
                                        padding:'10px 12px',borderRadius:'10px',
                                        border: dec === 'accepted' ? '1px solid rgba(16,185,129,0.3)' : dec === 'rejected' ? '1px solid rgba(148,163,184,0.18)' : sev?.border || '1px solid rgba(148,163,184,0.2)',
                                        background: dec === 'accepted' ? 'rgba(240,253,244,0.85)' : dec === 'rejected' ? 'rgba(248,250,252,0.85)' : sev?.bg || 'rgba(248,250,252,0.85)',
                                        opacity: dec === 'rejected' ? 0.6 : 1,
                                      }}>
                                        {/* Problem */}
                                        <div style={{ flex:'1 1 220px',minWidth:'180px' }}>
                                          <div style={{ display:'flex',alignItems:'center',gap:'6px',marginBottom:'4px',flexWrap:'wrap' }}>
                                            <span style={{ width:'7px',height:'7px',borderRadius:'999px',background: sev?.icon || '#64748b',flexShrink:0,display:'inline-block' }} />
                                            <span style={{ fontSize:'12px',fontWeight:800,color:'#0f172a' }}>{TYPE_LABELS[issue.type] || issue.type}</span>
                                            <span style={{ fontSize:'10px',fontWeight:700,padding:'1px 6px',borderRadius:'20px',background: sev?.badge || 'rgba(226,232,240,1)',color:'#475569',textTransform:'uppercase' }}>{issue.severity}</span>
                                            {issue.field.length > 0 && (
                                              <span style={{ fontSize:'10px',color:'#94a3b8',fontStyle:'italic' }}>fields: {issue.field.map(f => fieldLabels[f] || f).join(', ')}</span>
                                            )}
                                          </div>
                                          <div style={{ fontSize:'12px',color:'#475569',lineHeight:1.55 }}>{issue.message}</div>
                                        </div>
                                        {/* Editable fix fields */}
                                        <div style={{ flex:'1 1 180px',minWidth:'150px',padding:'8px 10px',borderRadius:'8px',background:'rgba(255,255,255,0.9)',border:'1px solid rgba(8,145,178,0.12)',fontSize:'12px',color:'#334155' }}>
                                          <div style={{ fontSize:'10px',fontWeight:700,color:'#64748b',textTransform:'uppercase',letterSpacing:'0.04em',marginBottom:'6px' }}>Correction</div>
                                          {(() => {
                                            const inferredFix = inferLocalFixForIssue(row, issue);
                                            if (!inferredFix) return <span style={{ color:'#94a3b8',fontStyle:'italic' }}>{issue.solutionText || 'Edit the cell directly above.'}</span>;
                                            return (
                                              <div style={{ display:'flex',flexDirection:'column',gap:'4px' }}>
                                                {Object.entries(inferredFix).map(([field, suggested]) => {
                                                  const userVal = editedFixes[index]?.[issIdx]?.[field];
                                                  const displayVal = userVal !== undefined ? userVal : suggested;
                                                  return (
                                                    <div key={field} style={{ display:'flex',alignItems:'center',gap:'4px' }}>
                                                      <span style={{ fontSize:'10px',fontWeight:700,color:'#0e7490',minWidth:'60px',flexShrink:0 }}>{fieldLabels[field] || field}</span>
                                                      <input
                                                        value={displayVal}
                                                        onChange={(e) => setEditedFixes(prev => ({
                                                          ...prev,
                                                          [index]: { ...(prev[index] || {}), [issIdx]: { ...(prev[index]?.[issIdx] || {}), [field]: e.target.value } },
                                                        }))}
                                                        style={{ flex:1,padding:'3px 6px',border:'1px solid rgba(8,145,178,0.3)',borderRadius:'5px',fontSize:'11px',background:'white',color:'#0f172a',minWidth:'0' }}
                                                      />
                                                    </div>
                                                  );
                                                })}
                                              </div>
                                            );
                                          })()}
                                        </div>
                                        {/* Action buttons */}
                                        <div style={{ display:'flex',gap:'5px',flexShrink:0,alignItems:'center' }}>
                                          <button
                                            onClick={() => {
                                              if (dec === 'accepted') { setDecision(index, issIdx, 'pending'); return; }
                                              const inferredFix = inferLocalFixForIssue(row, issue);
                                              const userEdits = editedFixes[index]?.[issIdx];
                                              const finalFix = (inferredFix || userEdits) ? { ...(inferredFix || {}), ...(userEdits || {}) } : null;
                                              if (!finalFix) return;
                                              setDecision(index, issIdx, 'accepted');
                                              setParsedData(prev => prev.map((r, ri) => {
                                                if (ri !== index) return r;
                                                const next = { ...r };
                                                Object.entries(finalFix).forEach(([field, value]) => { const col = columnMapping[field]; if (col) next[col] = value; });
                                                return next;
                                              }));
                                            }}
                                            disabled={!canApply && dec !== 'accepted'}
                                            style={{
                                              fontSize:'11px',padding:'6px 11px',borderRadius:'8px',
                                              border:'1px solid rgba(16,185,129,0.3)',
                                              background: dec === 'accepted' ? 'rgba(16,185,129,0.2)' : 'rgba(16,185,129,0.08)',
                                              color:'#047857',fontWeight:700,
                                              cursor: (!canApply && dec !== 'accepted') ? 'not-allowed' : 'pointer',
                                              opacity: (!canApply && dec !== 'accepted') ? 0.5 : 1,
                                            }}
                                          >{dec === 'accepted' ? '✓ Applied' : 'Apply'}</button>
                                          <button
                                            onClick={() => setDecision(index, issIdx, dec === 'rejected' ? 'pending' : 'rejected')}
                                            style={{
                                              fontSize:'11px',padding:'6px 11px',borderRadius:'8px',
                                              border:'1px solid rgba(100,116,139,0.2)',
                                              background: dec === 'rejected' ? 'rgba(100,116,139,0.14)' : 'rgba(100,116,139,0.06)',
                                              color:'#64748b',cursor:'pointer',fontWeight:700,
                                            }}
                                          >{dec === 'rejected' ? 'Ignored' : 'Ignore'}</button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            </td>
                          </tr>
                        );

                        return [dataRow, expandRow];
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div style={{ display:'flex',justifyContent:'flex-end',gap:'12px' }}>
              <button
                onClick={() => navigate(-1)}
                style={{ padding:'10px 20px',borderRadius:'10px',border:'1px solid rgba(8,145,178,0.25)',background:'white',color:'#0e7490',fontSize:'13px',fontWeight:600,cursor:'pointer' }}
              >
                Cancel
              </button>
              <button
                onClick={handleImport}
                disabled={isLoading || parsedData.length === 0}
                style={{
                  display:'flex',alignItems:'center',gap:'8px',padding:'10px 24px',borderRadius:'10px',border:'none',
                  cursor: isLoading||parsedData.length===0 ? 'not-allowed' : 'pointer',
                  background: isLoading||parsedData.length===0
                    ? 'rgba(8,145,178,0.4)'
                    : 'linear-gradient(135deg,#0891b2,#0e7490)',
                  color:'white',fontSize:'13px',fontWeight:600,boxShadow:'0 2px 10px rgba(8,145,178,0.3)',
                }}
              >
                {isLoading ? (
                  <><RefreshCw style={{ width:14,height:14,animation:'spin 1s linear infinite' }} /> Processing...</>
                ) : (
                  <><CheckCircle2 style={{ width:14,height:14 }} /> Import {parsedData.length} Participants</>
                )}
              </button>
            </div>
          </>
        )}
      </div>

      {/* Import Results Modal */}
      <Dialog open={showResultsModal} onOpenChange={setShowResultsModal}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto" style={{ background:'white',border:'1px solid rgba(8,145,178,0.2)',borderRadius:'16px' }}>
          <DialogHeader>
            <DialogTitle style={{ color:'#0e7490',display:'flex',alignItems:'center',gap:'8px',fontSize:'20px' }}>
              <CheckCircle2 style={{ width:24,height:24,color:'#059669' }} /> Import Completed
            </DialogTitle>
            <DialogDescription style={{ color:'#475569' }}>
              Summary of what was imported and any automatic normalizations applied.
            </DialogDescription>
          </DialogHeader>

          {importResults && (
            <div style={{ display:'flex',flexDirection:'column',gap:'20px',marginTop:'16px' }}>
              {/* Stats */}
              <div style={{ display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:'12px' }}>
                <Card style={{ background:'white',border:'1px solid rgba(8,145,178,0.15)',borderRadius:'12px' }}>
                  <CardContent className="pt-6">
                    <div style={{ textAlign:'center' }}>
                      <div style={{ fontSize:'32px',fontWeight:700,color:'#059669' }}>{importResults.created}</div>
                      <div style={{ fontSize:'12px',color:'#64748b',marginTop:'4px' }}>Created</div>
                    </div>
                  </CardContent>
                </Card>
                {importResults.duplicatesDeleted > 0 && (
                  <Card style={{ background:'white',border:'1px solid rgba(8,145,178,0.15)',borderRadius:'12px' }}>
                    <CardContent className="pt-6">
                      <div style={{ textAlign:'center' }}>
                        <div style={{ fontSize:'32px',fontWeight:700,color:'#d97706' }}>{importResults.duplicatesDeleted}</div>
                        <div style={{ fontSize:'12px',color:'#64748b',marginTop:'4px' }}>Duplicates Replaced</div>
                      </div>
                    </CardContent>
                  </Card>
                )}
                {importResults.failed > 0 && (
                  <Card style={{ background:'white',border:'1px solid rgba(8,145,178,0.15)',borderRadius:'12px' }}>
                    <CardContent className="pt-6">
                      <div style={{ textAlign:'center' }}>
                        <div style={{ fontSize:'32px',fontWeight:700,color:'#dc2626' }}>{importResults.failed}</div>
                        <div style={{ fontSize:'12px',color:'#64748b',marginTop:'4px' }}>Failed</div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Normalizations */}
              {importResults.normalizedFields?.total > 0 && (
                <Card style={{ background:'white',border:'1px solid rgba(8,145,178,0.15)',borderRadius:'12px' }}>
                  <CardHeader>
                    <CardTitle style={{ fontSize:'14px',color:'#0e7490',display:'flex',alignItems:'center',gap:'8px' }}>
                      <AlertCircle style={{ width:16,height:16,color:'#3b82f6' }} />
                      Data Normalizations ({importResults.normalizedFields.total})
                    </CardTitle>
                    <CardDescription style={{ color:'#64748b' }}>Automatically cleaned and normalized fields</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div style={{ maxHeight:'280px',overflowY:'auto',display:'flex',flexDirection:'column',gap:'12px' }}>
                      {importResults.normalizedFields.details.map((item: any, i: number) => (
                        <div key={i} style={{ borderLeft:'3px solid #3b82f6',paddingLeft:'12px',paddingTop:'4px',paddingBottom:'4px',background:'rgba(239,246,255,0.6)',borderRadius:'0 6px 6px 0' }}>
                          <div style={{ fontWeight:600,fontSize:'13px',color:'#0f172a',marginBottom:'6px' }}>{item.participant}</div>
                          {item.changes.map((ch: any, ci: number) => (
                            <div key={ci} style={{ display:'flex',alignItems:'center',gap:'8px',fontSize:'12px',color:'#334155',flexWrap:'wrap' }}>
                              <span style={{ fontWeight:600,color:'#0e7490',minWidth:'70px' }}>{ch.field}:</span>
                              <span style={{ textDecoration:'line-through',color:'#dc2626',background:'rgba(254,226,226,0.6)',padding:'0 4px',borderRadius:'4px' }}>{ch.before||'(empty)'}</span>
                              <ArrowRight style={{ width:11,height:11,color:'#94a3b8' }} />
                              <span style={{ fontWeight:600,color:'#059669',background:'rgba(240,253,244,0.8)',padding:'0 4px',borderRadius:'4px' }}>{ch.after||'(empty)'}</span>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Duplicates */}
              {importResults.duplicatesDeleted > 0 && importResults.duplicatesDetails && (
                <Card style={{ background:'white',border:'1px solid rgba(8,145,178,0.15)',borderRadius:'12px' }}>
                  <CardHeader>
                    <CardTitle style={{ fontSize:'14px',color:'#0e7490',display:'flex',alignItems:'center',gap:'8px' }}>
                      <Trash2 style={{ width:16,height:16,color:'#d97706' }} />
                      Deleted Duplicates ({importResults.duplicatesDeleted})
                    </CardTitle>
                    <CardDescription style={{ color:'#64748b' }}>Removed and replaced with fresh data from Excel</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div style={{ display:'flex',flexDirection:'column',gap:'6px' }}>
                      {importResults.duplicatesDetails.slice(0,5).map((d: any, i: number) => (
                        <div key={i} style={{ fontSize:'13px',padding:'8px 10px',background:'rgba(254,249,195,0.6)',borderRadius:'6px',borderLeft:'3px solid #d97706' }}>
                          <span style={{ fontWeight:600 }}>{d.participant.nom} {d.participant.prenom}</span>
                          <span style={{ color:'#64748b',marginLeft:'8px' }}>({d.participant.email})</span>
                          {d.deleted && <span style={{ marginLeft:'8px',fontSize:'11px',color:'#b45309' }}>• {d.deleted} record(s) replaced</span>}
                        </div>
                      ))}
                      {importResults.duplicatesDetails.length > 5 && (
                        <div style={{ fontSize:'12px',color:'#94a3b8',textAlign:'center',paddingTop:'4px' }}>... and {importResults.duplicatesDetails.length - 5} more</div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Failed */}
              {importResults.failed > 0 && importResults.failedDetails && (
                <Card style={{ background:'#fef2f2',border:'1px solid rgba(239,68,68,0.3)',borderRadius:'12px' }}>
                  <CardHeader>
                    <CardTitle style={{ fontSize:'14px',color:'#dc2626',display:'flex',alignItems:'center',gap:'8px' }}>
                      <AlertCircle style={{ width:16,height:16 }} /> Failed Imports ({importResults.failed})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div style={{ display:'flex',flexDirection:'column',gap:'6px' }}>
                      {importResults.failedDetails.map((f: any, i: number) => (
                        <div key={i} style={{ fontSize:'13px',padding:'8px 10px',background:'rgba(254,226,226,0.6)',borderRadius:'6px',borderLeft:'3px solid #dc2626' }}>
                          <span style={{ fontWeight:600 }}>{f.nom} {f.prenom}</span>
                          <span style={{ color:'#dc2626',marginLeft:'8px',fontSize:'12px' }}>• {f.error}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              <div style={{ display:'flex',justifyContent:'flex-end',gap:'10px',paddingTop:'12px',borderTop:'1px solid rgba(8,145,178,0.1)' }}>
                <button onClick={() => setShowResultsModal(false)} style={{ padding:'8px 16px',borderRadius:'8px',border:'1px solid rgba(8,145,178,0.25)',background:'white',color:'#0e7490',fontSize:'13px',fontWeight:600,cursor:'pointer' }}>
                  Close
                </button>
                <button onClick={() => navigate(`/sponsorships?eventId=${eventId}&refresh=${Date.now()}`)} style={{ display:'flex',alignItems:'center',gap:'6px',padding:'8px 16px',borderRadius:'8px',border:'none',background:'linear-gradient(135deg,#0891b2,#0e7490)',color:'white',fontSize:'13px',fontWeight:600,cursor:'pointer' }}>
                  View Sponsorships <ArrowRight style={{ width:13,height:13 }} />
                </button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
