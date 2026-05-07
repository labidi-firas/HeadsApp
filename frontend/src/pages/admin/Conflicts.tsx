import { useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  AlertTriangle,
  CheckCircle,
  XCircle,
  Building2,
  User,
  Calendar,
  FileText,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface Conflict {
  id: string;
  participantName: string;
  dateOfBirth: string;
  identityCard: string;
  labs: {
    name: string;
    declaredAt: string;
  }[];
  status: 'pending' | 'resolved';
}

const mockConflicts: Conflict[] = [
  {
    id: '1',
    participantName: 'Dr. Jean Dupont',
    dateOfBirth: '15/06/1980',
    identityCard: 'AB123456',
    labs: [
      { name: 'Laboratoire Pasteur', declaredAt: '10/03/2024 09:30' },
      { name: 'Pharma Solutions', declaredAt: '10/03/2024 10:15' },
    ],
    status: 'pending',
  },
  {
    id: '2',
    participantName: 'Dr. Marie Martin',
    dateOfBirth: '22/03/1975',
    identityCard: 'CD789012',
    labs: [
      { name: 'MedTech Labs', declaredAt: '10/03/2024 11:00' },
      { name: 'Laboratoire Pasteur', declaredAt: '10/03/2024 14:20' },
    ],
    status: 'pending',
  },
  {
    id: '3',
    participantName: 'Dr. Pierre Bernard',
    dateOfBirth: '08/11/1982',
    identityCard: 'EF345678',
    labs: [
      { name: 'Pharma Solutions', declaredAt: '09/03/2024 16:30' },
      { name: 'MedTech Labs', declaredAt: '10/03/2024 08:45' },
      { name: 'Laboratoire Pasteur', declaredAt: '10/03/2024 15:00' },
    ],
    status: 'pending',
  },
];

export default function AdminConflicts() {
  const [conflicts, setConflicts] = useState<Conflict[]>(mockConflicts);
  const [selectedConflict, setSelectedConflict] = useState<Conflict | null>(null);
  const [selectedLab, setSelectedLab] = useState<string | null>(null);

  const handleResolve = (conflictId: string, winningLab: string) => {
    setConflicts(conflicts.map(c => 
      c.id === conflictId ? { ...c, status: 'resolved' as const } : c
    ));
    setSelectedConflict(null);
    setSelectedLab(null);
  };

  const pendingConflicts = conflicts.filter(c => c.status === 'pending');
  const resolvedConflicts = conflicts.filter(c => c.status === 'resolved');

  return (
    <AppLayout 
      title="Conflict Resolution"
      subtitle="Manage multiple declarations for the same participant"
      layoutVariant="laboratory-dashboard"
    >
      <style>{`
        .admin-conflicts-pro .admin-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
      `}</style>
      <div className="admin-conflicts-pro space-y-6 animate-fade-in-up">
        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="shadow-lg relative overflow-hidden" style={{background: '#f59e0b'}}>
            <div className="absolute -top-8 -right-8 w-32 h-32 bg-amber-400 rounded-full opacity-30"></div>
            <CardContent className="pt-6 relative z-10">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-white/20 flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{pendingConflicts.length}</p>
                  <p className="text-sm text-amber-100">Pending Conflicts</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-lg relative overflow-hidden" style={{background: '#10b981'}}>
            <div className="absolute -top-8 -right-8 w-32 h-32 bg-emerald-400 rounded-full opacity-30"></div>
            <CardContent className="pt-6 relative z-10">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-white/20 flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{resolvedConflicts.length}</p>
                  <p className="text-sm text-emerald-100">Resolved Conflicts</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-lg relative overflow-hidden" style={{background: '#3b82f6'}}>
            <div className="absolute -top-8 -right-8 w-32 h-32 bg-blue-400 rounded-full opacity-30"></div>
            <CardContent className="pt-6 relative z-10">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-white/20 flex items-center justify-center">
                  <Building2 className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">3</p>
                  <p className="text-sm text-blue-100">Involved Laboratories</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Pending Conflicts */}
        <Card className="admin-card bg-white border-slate-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-900">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              Conflicts Pending Resolution
            </CardTitle>
            <CardDescription className="text-slate-600">
              These participants have been declared by multiple laboratories
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {pendingConflicts.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <CheckCircle className="w-12 h-12 mx-auto mb-4 text-green-600" />
                <p>No pending conflicts</p>
              </div>
            ) : (
              pendingConflicts.map((conflict) => (
                <div 
                  key={conflict.id}
                  className="p-4 border border-slate-200 rounded-lg space-y-4 bg-white hover:bg-slate-50"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
                        <User className="w-5 h-5 text-amber-600" />
                      </div>
                      <div>
                          <p className="font-medium text-slate-900">{conflict.participantName}</p>
                          <div className="flex gap-4 text-sm text-slate-500">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {conflict.dateOfBirth}
                          </span>
                          <span className="flex items-center gap-1">
                            <FileText className="w-3 h-3" />
                            {conflict.identityCard}
                          </span>
                        </div>
                      </div>
                    </div>
                    <Badge variant="secondary" className="bg-amber-50 text-amber-700 border border-amber-200">
                      {conflict.labs.length} laboratories
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {conflict.labs.map((lab, index) => (
                      <div 
                        key={index}
                        className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center gap-3"
                      >
                        <Building2 className="w-5 h-5 text-slate-400" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate text-slate-900">{lab.name}</p>
                          <p className="text-xs text-slate-500">{lab.declaredAt}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <Button 
                    className="w-full"
                    onClick={() => setSelectedConflict(conflict)}
                  >
                    Resolve this Conflict
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Resolution Dialog */}
        <Dialog open={!!selectedConflict} onOpenChange={() => setSelectedConflict(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Resolve Conflict</DialogTitle>
              <DialogDescription>
                Select the laboratory sponsoring {selectedConflict?.participantName}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-4">
              {selectedConflict?.labs.map((lab, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedLab(lab.name)}
                  className={`w-full p-4 border rounded-lg text-left transition-colors ${
                    selectedLab === lab.name 
                      ? 'border-primary bg-primary/5' 
                      : 'hover:bg-muted'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-4 h-4 rounded-full border-2 ${
                      selectedLab === lab.name 
                        ? 'border-primary bg-primary' 
                        : 'border-muted-foreground'
                    }`} />
                    <div>
                      <p className="font-medium">{lab.name}</p>
                      <p className="text-sm text-muted-foreground">Declared on {lab.declaredAt}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setSelectedConflict(null)}>
                Cancel
              </Button>
              <Button 
                onClick={() => selectedConflict && selectedLab && handleResolve(selectedConflict.id, selectedLab)}
                disabled={!selectedLab}
              >
                Confirm
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
