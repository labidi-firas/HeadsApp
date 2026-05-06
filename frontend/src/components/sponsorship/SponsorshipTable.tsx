import { Sponsorship } from '@/types';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { ScoreBadge } from './ScoreBadge';
import { StatusBadge } from './StatusBadge';
import { Button } from '@/components/ui/button';
import { Eye, Filter, Edit, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useState } from 'react';

interface SponsorshipTableProps {
  sponsorships: Sponsorship[];
  onViewDetails: (sponsorship: Sponsorship) => void;
  onEdit?: (sponsorship: Sponsorship) => void;
  onDelete?: (sponsorship: Sponsorship) => void;
  onBulkDelete?: (ids: string[]) => void;
}

export function SponsorshipTable({ 
  sponsorships, 
  onViewDetails, 
  onEdit, 
  onDelete,
  onBulkDelete 
}: SponsorshipTableProps) {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [scoreFilter, setScoreFilter] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const filteredSponsorships = sponsorships.filter((s) => {
    if (statusFilter !== 'all' && s.status !== statusFilter) return false;
    if (scoreFilter === 'high' && s.similarityScore < 85) return false;
    if (scoreFilter === 'medium' && (s.similarityScore < 60 || s.similarityScore >= 85)) return false;
    if (scoreFilter === 'low' && s.similarityScore >= 60) return false;
    return true;
  });

  // Pagination
  const totalPages = Math.ceil(filteredSponsorships.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedSponsorships = filteredSponsorships.slice(startIndex, endIndex);

  // Reset to page 1 when filters change
  const handleFilterChange = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    setCurrentPage(1);
  };

  // Select/Deselect all on current page
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const pageIds = paginatedSponsorships.map(s => s.id);
      setSelectedIds(prev => [...new Set([...prev, ...pageIds])]);
    } else {
      const pageIds = new Set(paginatedSponsorships.map(s => s.id));
      setSelectedIds(prev => prev.filter(id => !pageIds.has(id)));
    }
  };

  // Toggle individual selection
  const handleSelectOne = (id: string) => (checked: boolean) => {
    if (checked) {
      setSelectedIds(prev => [...prev, id]);
    } else {
      setSelectedIds(prev => prev.filter(selectedId => selectedId !== id));
    }
  };

  // Check if all on current page are selected
  const allPageSelected = paginatedSponsorships.length > 0 && 
    paginatedSponsorships.every(s => selectedIds.includes(s.id));

  const somePageSelected = paginatedSponsorships.some(s => selectedIds.includes(s.id)) && !allPageSelected;

  const handleBulkDelete = () => {
    if (onBulkDelete && selectedIds.length > 0) {
      onBulkDelete(selectedIds);
      setSelectedIds([]);
    }
  };

  return (
    <div className="space-y-4">
      {/* Filters and Bulk Actions */}
      <div className="flex items-center gap-4 p-4 rounded-lg" style={{ background: 'rgba(8,145,178,0.05)', border: '1px solid rgba(8,145,178,0.15)' }}>
        <Filter className="w-4 h-4 text-muted-foreground" />
        <span className="text-sm text-muted-foreground">Filter by:</span>

        <Select value={statusFilter} onValueChange={handleFilterChange(setStatusFilter)}>
          <SelectTrigger className="w-40" style={{ background: 'white', border: '1px solid rgba(8,145,178,0.3)', color: '#0e7490' }}>
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent style={{ background: 'white', border: '1px solid rgba(8,145,178,0.2)', color: '#0f172a' }}>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="validated">Validated</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>

        <Select value={scoreFilter} onValueChange={handleFilterChange(setScoreFilter)}>
          <SelectTrigger className="w-40" style={{ background: 'white', border: '1px solid rgba(8,145,178,0.3)', color: '#0e7490' }}>
            <SelectValue placeholder="Score" />
          </SelectTrigger>
          <SelectContent style={{ background: 'white', border: '1px solid rgba(8,145,178,0.2)', color: '#0f172a' }}>
            <SelectItem value="all">All scores</SelectItem>
            <SelectItem value="high">High (≥85%)</SelectItem>
            <SelectItem value="medium">Medium (60-84%)</SelectItem>
            <SelectItem value="low">Low (&lt;60%)</SelectItem>
          </SelectContent>
        </Select>

        <div className="ml-auto flex items-center gap-3">
          {selectedIds.length > 0 && onBulkDelete && (
            <Button
              variant="destructive"
              size="sm"
              onClick={handleBulkDelete}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Delete Selected ({selectedIds.length})
            </Button>
          )}
          <span className="text-sm text-muted-foreground">
            {filteredSponsorships.length} result(s)
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-lg overflow-hidden" style={{ border: '1px solid rgba(8,145,178,0.15)', background: 'white' }}>
        <Table>
          <TableHeader style={{ background: 'rgba(8,145,178,0.06)' }}>
            <TableRow style={{ borderBottom: '1px solid rgba(8,145,178,0.15)' }}>
              <TableHead className="w-12" style={{ color: '#0e7490', fontWeight: 600 }}>
                <Checkbox
                  checked={allPageSelected}
                  onCheckedChange={handleSelectAll}
                  aria-label="Select all"
                  className={somePageSelected ? "data-[state=checked]:bg-primary/50" : ""}
                />
              </TableHead>
              <TableHead style={{ color: '#0e7490', fontWeight: 600 }}>Name</TableHead>
              <TableHead style={{ color: '#0e7490', fontWeight: 600 }}>Date of Birth</TableHead>
              <TableHead style={{ color: '#0e7490', fontWeight: 600 }}>ID Card</TableHead>
              <TableHead style={{ color: '#0e7490', fontWeight: 600 }}>Email</TableHead>
              <TableHead style={{ color: '#0e7490', fontWeight: 600 }}>Phone</TableHead>
              <TableHead style={{ color: '#0e7490', fontWeight: 600 }}>Institution</TableHead>
              <TableHead style={{ color: '#0e7490', fontWeight: 600 }}>Function</TableHead>
              <TableHead style={{ color: '#0e7490', fontWeight: 600 }}>City</TableHead>
              <TableHead style={{ color: '#0e7490', fontWeight: 600 }}>AI Score</TableHead>
              <TableHead style={{ color: '#0e7490', fontWeight: 600 }}>Status</TableHead>
              <TableHead className="text-right" style={{ color: '#0e7490', fontWeight: 600 }}>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedSponsorships.map((sponsorship) => (
              <TableRow
                key={sponsorship.id}
                className="cursor-pointer transition-colors"
                style={{ color: '#0f172a', borderBottom: '1px solid rgba(8,145,178,0.08)' }}
                onClick={() => onViewDetails(sponsorship)}
                onMouseEnter={e => (e.currentTarget as HTMLTableRowElement).style.background = 'rgba(8,145,178,0.04)'}
                onMouseLeave={e => (e.currentTarget as HTMLTableRowElement).style.background = ''}
              >
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <Checkbox
                    checked={selectedIds.includes(sponsorship.id)}
                    onCheckedChange={handleSelectOne(sponsorship.id)}
                    aria-label={`Select ${sponsorship.participant.nom}`}
                  />
                </TableCell>
                <TableCell className="font-medium" style={{ color: '#0f172a' }}>
                  {sponsorship.participant.prenom} {sponsorship.participant.nom}
                </TableCell>
                <TableCell style={{ color: '#475569', fontSize: '13px' }}>
                  {sponsorship.participant.dateOfBirth || <span style={{ color: '#94a3b8' }}>-</span>}
                </TableCell>
                <TableCell style={{ color: '#475569', fontSize: '13px', fontFamily: 'monospace' }}>
                  {sponsorship.participant.identityCard || <span style={{ color: '#94a3b8' }}>-</span>}
                </TableCell>
                <TableCell style={{ color: '#475569', fontSize: '13px' }}>
                  {sponsorship.participant.email || <span style={{ color: '#94a3b8' }}>-</span>}
                </TableCell>
                <TableCell style={{ color: '#475569', fontSize: '13px', whiteSpace: 'nowrap' }}>
                  {sponsorship.participant.telephone || <span style={{ color: '#94a3b8' }}>-</span>}
                </TableCell>
                <TableCell style={{ color: '#475569', fontSize: '13px' }}>
                  {sponsorship.participant.institution || <span style={{ color: '#94a3b8' }}>-</span>}
                </TableCell>
                <TableCell style={{ color: '#475569', fontSize: '13px' }}>
                  {sponsorship.participant.fonction || <span style={{ color: '#94a3b8' }}>-</span>}
                </TableCell>
                <TableCell style={{ color: '#475569', fontSize: '13px' }}>
                  {sponsorship.participant.ville || <span style={{ color: '#94a3b8' }}>-</span>}
                </TableCell>
                <TableCell>
                  <ScoreBadge score={sponsorship.similarityScore} />
                </TableCell>
                <TableCell>
                  <StatusBadge status={sponsorship.status} />
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        onViewDetails(sponsorship);
                      }}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                    {onEdit && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEdit(sponsorship);
                        }}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                    )}
                    {onDelete && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDelete(sponsorship);
                        }}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {filteredSponsorships.length === 0 && (
          <div className="p-8 text-center text-muted-foreground">
            No declarations match the selected filters.
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between p-4 rounded-lg" style={{ background: 'white', border: '1px solid rgba(8,145,178,0.15)', color: '#475569' }}>
          <div className="text-sm" style={{ color: '#475569' }}>
            Showing {startIndex + 1} to {Math.min(endIndex, filteredSponsorships.length)} of{' '}
            {filteredSponsorships.length} results
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </Button>
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                <Button
                  key={page}
                  variant={page === currentPage ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCurrentPage(page)}
                  className="w-8"
                >
                  {page}
                </Button>
              ))}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
