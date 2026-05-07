import { useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { mockParticipants, mockEvents } from '@/data/mockData';
import { Upload, FileSpreadsheet, CheckCircle, Search, Download } from 'lucide-react';
import { Participant } from '@/types';

export default function AdminParticipants() {
  const [participants, setParticipants] = useState<Participant[]>(mockParticipants);
  const [selectedEvent, setSelectedEvent] = useState<string>('1');
  const [searchQuery, setSearchQuery] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  const filteredParticipants = participants.filter(p =>
    p.prenom.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.nom.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Pagination calculations
  const totalPages = Math.ceil(filteredParticipants.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentParticipants = filteredParticipants.slice(startIndex, endIndex);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    // Simulate upload
    await new Promise(resolve => setTimeout(resolve, 1500));
    setIsUploading(false);

    // Reset file input
    e.target.value = '';
  };

  return (
    <AppLayout
      title="Official Participants"
      subtitle="Manage the official list of registered participants"
      layoutVariant="laboratory-dashboard"
    >
      <style>{`
        .admin-participants-pro .admin-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        .admin-participants-pro table thead tr {
          background-color: #f8fafc;
          border-bottom: 2px solid #e2e8f0;
        }
        .admin-participants-pro table tbody tr:hover {
          background-color: #f8fafc;
        }
      `}</style>
      <div className="admin-participants-pro space-y-6 animate-fade-in-up">
        {/* Event Selection & Upload */}
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-end justify-between">
          <div className="space-y-2">
            <Label>Event</Label>
            <Select value={selectedEvent} onValueChange={setSelectedEvent}>
              <SelectTrigger className="w-[300px] border-slate-300 bg-white text-slate-900">
                <SelectValue placeholder="Select an event" />
              </SelectTrigger>
              <SelectContent>
                {mockEvents.map(event => (
                  <SelectItem key={event.id} value={event.id}>
                    {event.nom}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-3">
            <Button variant="outline" className="border-slate-300 bg-white text-slate-900 hover:bg-slate-50">
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
            <div className="relative">
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <Button disabled={isUploading}>
                <Upload className="w-4 h-4 mr-2" />
                {isUploading ? 'Importing...' : 'Import Official List'}
              </Button>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="shadow-lg relative overflow-hidden" style={{background: '#3b82f6'}}>
            <div className="absolute -top-8 -right-8 w-32 h-32 bg-blue-400 rounded-full opacity-30"></div>
            <CardContent className="pt-6 relative z-10">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-white/20 flex items-center justify-center">
                  <FileSpreadsheet className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{participants.length}</p>
                  <p className="text-sm text-blue-100">Official Participants</p>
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
                  <p className="text-2xl font-bold text-white">89%</p>
                  <p className="text-sm text-emerald-100">Match Rate</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-lg relative overflow-hidden" style={{background: '#f59e0b'}}>
            <div className="absolute -top-8 -right-8 w-32 h-32 bg-amber-400 rounded-full opacity-30"></div>
            <CardContent className="pt-6 relative z-10">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-white/20 flex items-center justify-center">
                  <FileSpreadsheet className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">3</p>
                  <p className="text-sm text-amber-100">Conflicts to Resolve</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search & Table */}
        <Card className="admin-card bg-white border-slate-200">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-slate-900">Participant List</CardTitle>
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                <Input
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 border-slate-300 bg-white text-slate-900 placeholder:text-slate-400"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="border-slate-200">
                  <TableHead className="text-slate-900">Name</TableHead>
                  <TableHead className="text-slate-900">Date of Birth</TableHead>
                  <TableHead className="text-slate-900">Identity Card</TableHead>
                  <TableHead className="text-slate-900">Email</TableHead>
                  <TableHead className="text-slate-900">Specialty</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {currentParticipants.map((participant) => (
                  <TableRow key={participant.id} className="border-slate-200 hover:bg-slate-50">
                    <TableCell className="font-medium text-slate-900">
                      {participant.prenom} {participant.nom}
                    </TableCell>
                    <TableCell className="text-slate-700">{participant.dateOfBirth}</TableCell>
                    <TableCell>
                      <code className="text-xs bg-slate-100 border border-slate-300 text-slate-900 px-2 py-1 rounded">
                        {participant.identityCard}
                      </code>
                    </TableCell>
                    <TableCell className="text-slate-700">{participant.email}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="border-slate-300 text-slate-700 bg-slate-50">{participant.specialty}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {/* Pagination */}
            {filteredParticipants.length > 0 && totalPages > 1 && (
              <div className="mt-6 flex items-center justify-center gap-2">
                <Button
                  variant="outline"
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>
                
                <div className="flex items-center gap-2">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => {
                    if (
                      page === 1 ||
                      page === totalPages ||
                      (page >= currentPage - 1 && page <= currentPage + 1)
                    ) {
                      return (
                        <Button
                          key={page}
                          variant={currentPage === page ? "default" : "outline"}
                          onClick={() => setCurrentPage(page)}
                          className="w-10"
                        >
                          {page}
                        </Button>
                      );
                    } else if (
                      page === currentPage - 2 ||
                      page === currentPage + 2
                    ) {
                      return <span key={page} className="text-slate-500">...</span>;
                    }
                    return null;
                  })}
                </div>

                <Button
                  variant="outline"
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                >
                  Next
                </Button>
                
                <div className="ml-4 text-sm text-slate-600">
                  Page {currentPage} of {totalPages} ({filteredParticipants.length} participants)
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
