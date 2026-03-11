import { useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ArrowLeft, Upload, FileSpreadsheet, AlertCircle, CheckCircle2, Download, ArrowRight, Trash2 } from 'lucide-react';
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

  const requiredFields = ['nom', 'prenom', 'email', 'specialite'];
  const optionalFields = ['dateNaissance', 'carteIdentite', 'telephone', 'ville', 'codePostal', 'adresse', 'institution', 'fonction', 'notes'];

  // Field labels mapping (internal name -> display label)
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

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    const fileExtension = selectedFile.name.split('.').pop()?.toLowerCase();
    
    if (!['csv', 'xlsx', 'xls'].includes(fileExtension || '')) {
      toast.error('Invalid file format. Please upload CSV or Excel files only.');
      return;
    }

    setFile(selectedFile);
    setParsedData([]);
    setHeaders([]);
    setValidationErrors([]);
    parseFile(selectedFile);
  };

  const parseFile = async (file: File) => {
    setIsParsing(true);
    const fileExtension = file.name.split('.').pop()?.toLowerCase();

    try {
      if (fileExtension === 'csv') {
        // Parse CSV using Papaparse
        Papa.parse(file, {
          header: true,
          skipEmptyLines: true,
          complete: (results) => {
            const headers = results.meta.fields || [];
            setHeaders(headers);
            setParsedData(results.data as ParsedRow[]);
            autoMapColumns(headers);
            setIsParsing(false);
            toast.success(`Parsed ${results.data.length} rows - Ready to import`, { duration: 2000 });
            
            // Scroll to column mapping section
            setTimeout(() => {
              const columnMappingSection = document.querySelector('[data-section="column-mapping"]');
              if (columnMappingSection) {
                columnMappingSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
            }, 300);
          },
          error: (error) => {
            console.error('CSV parsing error:', error);
            toast.error('Error parsing CSV file');
            setIsParsing(false);
          },
        });
      } else if (fileExtension === 'xlsx' || fileExtension === 'xls') {
        // Parse Excel using SheetJS
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const data = new Uint8Array(e.target?.result as ArrayBuffer);
            const workbook = XLSX.read(data, { type: 'array' });
            
            // Get first sheet
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            
            // Convert to JSON
            const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
            
            if (jsonData.length < 2) {
              toast.error('File must contain headers and at least one data row');
              setIsParsing(false);
              return;
            }

            // Extract headers from first row
            const headers = jsonData[0].map(h => String(h || '').trim());
            setHeaders(headers);

            // Extract data rows
            const rows = jsonData.slice(1).map(row => {
              const obj: any = {};
              headers.forEach((header, index) => {
                obj[header] = row[index] !== undefined ? String(row[index]) : '';
              });
              return obj;
            }).filter(row => {
              // Filter out completely empty rows
              return Object.values(row).some(val => val !== '');
            });

            setParsedData(rows);
            autoMapColumns(headers);
            setIsParsing(false);
            toast.success(`Parsed ${rows.length} rows - Ready to import`, { duration: 2000 });
            
            // Scroll to column mapping section
            setTimeout(() => {
              const columnMappingSection = document.querySelector('[data-section="column-mapping"]');
              if (columnMappingSection) {
                columnMappingSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
            }, 300);
          } catch (error) {
            console.error('Excel parsing error:', error);
            toast.error('Error parsing Excel file');
            setIsParsing(false);
          }
        };
        reader.readAsArrayBuffer(file);
      }
    } catch (error) {
      console.error('File parsing error:', error);
      toast.error('Error parsing file');
      setIsParsing(false);
    }
  };

  const autoMapColumns = (headers: string[]) => {
    const mapping: Record<string, string> = {};
    
    // Common header variations for auto-mapping
    const headerMappings: Record<string, string[]> = {
      nom: ['nom', 'last name', 'lastname', 'surname', 'family name'],
      prenom: ['prenom', 'prénom', 'first name', 'firstname', 'given name'],
      email: ['email', 'e-mail', 'mail', 'courriel'],
      specialite: ['specialite', 'spécialité', 'specialty', 'speciality', 'spécialité médicale'],
      dateNaissance: ['date_naissance', 'date de naissance', 'date of birth', 'dob', 'birth date', 'naissance'],
      carteIdentite: ['carte_identite', 'carte identite', 'carte d\'identité', 'id card', 'identity card', 'cin', 'cni'],
      telephone: ['telephone', 'téléphone', 'phone', 'tel', 'mobile', 'gsm'],
      ville: ['ville', 'city', 'town'],
      codePostal: ['code_postal', 'code postal', 'postal code', 'zip code', 'zip', 'postcode'],
      adresse: ['adresse', 'address', 'street', 'rue'],
      institution: ['institution', 'organization', 'organisation', 'company', 'etablissement'],
      fonction: ['fonction', 'function', 'position', 'job title', 'title', 'poste'],
      notes: ['notes', 'note', 'comments', 'remarques', 'observations'],
    };

    headers.forEach(header => {
      const normalizedHeader = header.toLowerCase().trim();
      
      for (const [field, variations] of Object.entries(headerMappings)) {
        if (variations.includes(normalizedHeader)) {
          mapping[field] = header;
          break;
        }
      }
    });

    setColumnMapping(mapping);
    
    // Initialize all columns as visible by default
    const visibility: Record<string, boolean> = {};
    headers.forEach(header => {
      visibility[header] = true;
    });
    setVisibleColumns(visibility);
  };

  const validateData = (): boolean => {
    const errors: string[] = [];

    // Check if all required fields are mapped
    requiredFields.forEach(field => {
      if (!columnMapping[field]) {
        errors.push(`Required field "${fieldLabels[field] || field}" is not mapped`);
      }
    });

    if (errors.length > 0) {
      setValidationErrors(errors);
      return false;
    }

    // Validate each row
    const dataErrors: string[] = [];
    parsedData.forEach((row, index) => {
      requiredFields.forEach(field => {
        const columnName = columnMapping[field];
        const value = row[columnName];
        
        if (!value || String(value).trim() === '') {
          dataErrors.push(`Row ${index + 1}: Missing ${fieldLabels[field] || field}`);
        }
      });

      // Validate email format (normalize first: trim and lowercase)
      const emailColumn = columnMapping.email;
      const email = row[emailColumn];
      const normalizedEmail = email ? String(email).trim().toLowerCase().replace(/\s+/g, '') : '';
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (normalizedEmail && !emailRegex.test(normalizedEmail)) {
        dataErrors.push(`Row ${index + 1}: Invalid email format`);
      }
    });

    if (dataErrors.length > 0) {
      setValidationErrors(dataErrors.slice(0, 10)); // Show first 10 errors
      if (dataErrors.length > 10) {
        setValidationErrors(prev => [...prev, `... and ${dataErrors.length - 10} more errors`]);
      }
      return false;
    }

    setValidationErrors([]);
    return true;
  };

  const handleImport = async () => {
    const labId = user?.laboratoireId || user?.laboratoire?.id;
    if (!labId) {
      toast.error('Error: Laboratory not identified');
      return;
    }

    if (!eventId) {
      toast.error('Error: No event selected');
      return;
    }

    if (!validateData()) {
      toast.error('Please fix validation errors before importing');
      return;
    }

    setIsLoading(true);
    try {
      // Transform data to match API format
      const transformedData = parsedData.map(row => {
        const participant: any = {};
        
        Object.entries(columnMapping).forEach(([field, columnName]) => {
          participant[field] = row[columnName];
        });

        return {
          ...participant,
          laboratoireId: labId,
          eventId: eventId,
        };
      });

      // Send to backend
      const response = await axios.post(
        `${API_URL}/prises-en-charge/import`,
        { participants: transformedData },
        { withCredentials: true }
      );

      console.log('Import response:', response.data);

      if (response.data.success) {
        const { created, failed, failedDetails, duplicatesDeleted, normalizedFields, duplicatesDetails } = response.data.data;
        
        // Store results and show modal
        setImportResults({
          created,
          failed,
          failedDetails,
          duplicatesDeleted,
          normalizedFields,
          duplicatesDetails,
        });
        setShowResultsModal(true);
      }
    } catch (error: any) {
      console.error('Import error:', error);
      toast.error(error.response?.data?.message || error.response?.data?.error || 'Error importing participants');
    } finally {
      setIsLoading(false);
    }
  };

  const downloadTemplate = () => {
    const template = [
      ['nom', 'prenom', 'email', 'specialite'],
      ['Doe', 'John', 'john.doe@example.com', 'Cardiology'],
      ['Smith', 'Jane', 'jane.smith@example.com', 'Neurology'],
    ];

    const ws = XLSX.utils.aoa_to_sheet(template);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Participants');
    XLSX.writeFile(wb, 'participant_import_template.xlsx');
    toast.success('Template downloaded');
  };

  return (
    <AppLayout
      title="Import Participants"
      subtitle="Upload CSV or Excel files with participant lists"
    >
      <div className="container mx-auto p-6 max-w-6xl">
        {/* Header Actions */}
        <div className="flex items-center justify-between mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <Button variant="outline" onClick={downloadTemplate}>
            <Download className="h-4 w-4 mr-2" />
            Download Template
          </Button>
        </div>

        {/* File Upload */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Upload File</CardTitle>
            <CardDescription>
              Supported formats: CSV, XLSX, XLS. File should contain headers in the first row.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="border-2 border-dashed rounded-lg p-8 text-center">
              <input
                type="file"
                id="file-upload"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileSelect}
                className="hidden"
              />
              <label htmlFor="file-upload" className="cursor-pointer">
                <div className="flex flex-col items-center gap-2">
                  {file ? (
                    <>
                      <FileSpreadsheet className="h-12 w-12 text-green-500" />
                      <p className="text-sm font-medium">{file.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {(file.size / 1024).toFixed(2)} KB
                      </p>
                    </>
                  ) : (
                    <>
                      <Upload className="h-12 w-12 text-muted-foreground" />
                      <p className="text-sm font-medium">Click to upload or drag and drop</p>
                      <p className="text-xs text-muted-foreground">CSV, XLSX, or XLS (max 10MB)</p>
                    </>
                  )}
                </div>
              </label>
            </div>
            {isParsing && (
              <div className="mt-4 text-center text-sm text-muted-foreground">
                Parsing file...
              </div>
            )}
          </CardContent>
        </Card>

        {/* Column Mapping */}
        {parsedData.length > 0 && (
          <>
            <Card className="mb-6" data-section="column-mapping">
              <CardHeader>
                <CardTitle>Column Mapping</CardTitle>
                <CardDescription>
                  Map file columns to required fields. Auto-detected mappings are shown below.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {/* Column Visibility Controls */}
                <div className="mb-6 p-4 bg-muted/30 rounded-lg border">
                  <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                    <FileSpreadsheet className="h-4 w-4" />
                    Column Visibility
                  </h4>
                  <p className="text-xs text-muted-foreground mb-3">
                    Select which columns to display in the mapping and preview
                  </p>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                    {headers.map(header => (
                      <label
                        key={header}
                        className="flex items-center gap-2 cursor-pointer hover:bg-background/50 p-2 rounded transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={visibleColumns[header] ?? true}
                          onChange={(e) => setVisibleColumns({
                            ...visibleColumns,
                            [header]: e.target.checked
                          })}
                          className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                        />
                        <span className="text-sm truncate" title={header}>
                          {header}
                        </span>
                      </label>
                    ))}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const allVisible: Record<string, boolean> = {};
                        headers.forEach(h => allVisible[h] = true);
                        setVisibleColumns(allVisible);
                      }}
                    >
                      Select All
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const allHidden: Record<string, boolean> = {};
                        headers.forEach(h => allHidden[h] = false);
                        setVisibleColumns(allHidden);
                      }}
                    >
                      Deselect All
                    </Button>
                  </div>
                </div>

                {/* Field Mapping */}
                <div className="space-y-3">
                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-foreground">Required Fields</h4>
                    {requiredFields.map(field => (
                      <div key={field} className="flex items-center gap-4">
                        <label className="w-32 text-sm font-medium flex items-center gap-1">
                          {fieldLabels[field] || field}
                          {requiredFields.includes(field) && (
                            <span className="text-red-500">*</span>
                          )}
                        </label>
                        <select
                          value={columnMapping[field] || ''}
                          onChange={(e) => setColumnMapping({ ...columnMapping, [field]: e.target.value })}
                          className="flex-1 px-3 py-2 border rounded-md"
                        >
                          <option value="">-- Select column --</option>
                          {headers.filter(h => visibleColumns[h] ?? true).map(header => (
                            <option key={header} value={header}>{header}</option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-3 pt-4 border-t">
                    <h4 className="text-sm font-semibold text-foreground">Optional Fields</h4>
                    {optionalFields.map(field => (
                      <div key={field} className="flex items-center gap-4">
                        <label className="w-32 text-sm font-medium">
                          {fieldLabels[field] || field}
                        </label>
                        <select
                          value={columnMapping[field] || ''}
                          onChange={(e) => setColumnMapping({ ...columnMapping, [field]: e.target.value })}
                          className="flex-1 px-3 py-2 border rounded-md"
                        >
                          <option value="">-- Select column --</option>
                          {headers.filter(h => visibleColumns[h] ?? true).map(header => (
                            <option key={header} value={header}>{header}</option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Validation Errors */}
            {validationErrors.length > 0 && (
              <Card className="mb-6 border-red-200 bg-red-50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-red-700">
                    <AlertCircle className="h-5 w-5" />
                    Validation Errors
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-1 text-sm text-red-600">
                    {validationErrors.map((error, index) => (
                      <li key={index}>• {error}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            {/* Data Preview */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>Data Preview</CardTitle>
                <CardDescription>
                  {parsedData.length} rows will be imported
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b bg-muted/50">
                      <tr>
                        <th className="px-3 py-2 text-left font-medium">#</th>
                        {Object.entries(columnMapping)
                          .filter(([_, columnName]) => visibleColumns[columnName] ?? true)
                          .map(([field]) => (
                            <th key={field} className="px-3 py-2 text-left font-medium">
                              {fieldLabels[field] || field}
                              {requiredFields.includes(field) && (
                                <span className="text-red-500 ml-1">*</span>
                              )}
                            </th>
                          ))}
                      </tr>
                    </thead>
                    <tbody>
                      {parsedData.slice(0, 10).map((row, index) => (
                        <tr key={index} className="border-b hover:bg-muted/30">
                          <td className="px-3 py-2 text-muted-foreground">{index + 1}</td>
                          {Object.entries(columnMapping)
                            .filter(([_, columnName]) => visibleColumns[columnName] ?? true)
                            .map(([field, columnName]) => (
                              <td key={field} className="px-3 py-2">
                                {row[columnName] || <span className="text-muted-foreground">-</span>}
                              </td>
                            ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {parsedData.length > 10 && (
                    <p className="text-center text-sm text-muted-foreground mt-3">
                      ... and {parsedData.length - 10} more rows
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => navigate(-1)}>
                Cancel
              </Button>
              <Button 
                onClick={handleImport} 
                disabled={isLoading || parsedData.length === 0}
              >
                {isLoading ? (
                  <>Processing...</>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Import {parsedData.length} Participants
                  </>
                )}
              </Button>
            </div>
          </>
        )}
      </div>

      {/* Import Results Modal */}
      <Dialog open={showResultsModal} onOpenChange={setShowResultsModal}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <CheckCircle2 className="h-6 w-6 text-green-600" />
              Import Completed Successfully
            </DialogTitle>
            <DialogDescription>
              Here's a summary of what was imported and any data modifications that were applied
            </DialogDescription>
          </DialogHeader>

          {importResults && (
            <div className="space-y-6 mt-4">
              {/* Summary Stats */}
              <div className="grid grid-cols-3 gap-4">
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-green-600">{importResults.created}</div>
                      <div className="text-sm text-muted-foreground mt-1">Created</div>
                    </div>
                  </CardContent>
                </Card>
                
                {importResults.duplicatesDeleted > 0 && (
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <div className="text-3xl font-bold text-orange-600">{importResults.duplicatesDeleted}</div>
                        <div className="text-sm text-muted-foreground mt-1">Duplicates Replaced</div>
                      </div>
                    </CardContent>
                  </Card>
                )}
                
                {importResults.failed > 0 && (
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <div className="text-3xl font-bold text-red-600">{importResults.failed}</div>
                        <div className="text-sm text-muted-foreground mt-1">Failed</div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Data Modifications */}
              {importResults.normalizedFields && importResults.normalizedFields.total > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <AlertCircle className="h-5 w-5 text-blue-600" />
                      Data Modifications ({importResults.normalizedFields.total} participants)
                    </CardTitle>
                    <CardDescription>
                      The following data was automatically cleaned and normalized
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4 max-h-96 overflow-y-auto">
                      {importResults.normalizedFields.details.map((item: any, index: number) => (
                        <div key={index} className="border-l-2 border-blue-500 pl-4 py-2 bg-blue-50/50 rounded-r">
                          <div className="font-semibold text-sm text-gray-900 mb-2">
                            {item.participant}
                          </div>
                          <div className="space-y-1">
                            {item.changes.map((change: any, changeIndex: number) => (
                              <div key={changeIndex} className="text-xs text-gray-700 flex items-start gap-2">
                                <span className="font-medium capitalize min-w-[80px] flex-shrink-0">{change.field}:</span>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-red-600 line-through px-2 py-0.5 bg-red-50 rounded">
                                    {change.before || '(empty)'}
                                  </span>
                                  <ArrowRight className="h-3 w-3 text-gray-400 flex-shrink-0" />
                                  <span className="text-green-600 font-medium px-2 py-0.5 bg-green-50 rounded">
                                    {change.after || '(empty)'}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Duplicates Details */}
              {importResults.duplicatesDeleted > 0 && importResults.duplicatesDetails && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Trash2 className="h-5 w-5 text-orange-600" />
                      Deleted Duplicates ({importResults.duplicatesDeleted})
                    </CardTitle>
                    <CardDescription>
                      These existing records were removed and replaced with fresh data from Excel
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {importResults.duplicatesDetails.slice(0, 5).map((dup: any, index: number) => (
                        <div key={index} className="text-sm p-2 bg-orange-50 rounded border-l-2 border-orange-500">
                          <span className="font-medium">{dup.participant.nom} {dup.participant.prenom}</span>
                          <span className="text-muted-foreground ml-2">({dup.participant.email})</span>
                          {dup.deleted && (
                            <span className="ml-2 text-xs text-orange-600">
                              • {dup.deleted} record(s) deleted
                            </span>
                          )}
                        </div>
                      ))}
                      {importResults.duplicatesDetails.length > 5 && (
                        <div className="text-xs text-muted-foreground text-center pt-2">
                          ... and {importResults.duplicatesDetails.length - 5} more
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Failed Imports */}
              {importResults.failed > 0 && importResults.failedDetails && (
                <Card className="border-red-200">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2 text-red-600">
                      <AlertCircle className="h-5 w-5" />
                      Failed Imports ({importResults.failed})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {importResults.failedDetails.map((fail: any, index: number) => (
                        <div key={index} className="text-sm p-2 bg-red-50 rounded border-l-2 border-red-500">
                          <span className="font-medium">{fail.nom} {fail.prenom}</span>
                          <span className="text-red-600 ml-2 text-xs">• {fail.error}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Action Button */}
              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button variant="outline" onClick={() => setShowResultsModal(false)}>
                  Close
                </Button>
                <Button onClick={() => navigate(`/sponsorships?eventId=${eventId}&refresh=${Date.now()}`)}>
                  View Sponsorships
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
