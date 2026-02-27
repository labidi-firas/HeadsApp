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
      <div className="flex items-center gap-4 p-4 bg-card rounded-lg border">
        <Filter className="w-4 h-4 text-muted-foreground" />
        <span className="text-sm text-muted-foreground">Filter by:</span>

        <Select value={statusFilter} onValueChange={handleFilterChange(setStatusFilter)}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="validated">Validated</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>

        <Select value={scoreFilter} onValueChange={handleFilterChange(setScoreFilter)}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Score" />
          </SelectTrigger>
          <SelectContent>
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
      <div className="border rounded-lg bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="w-12">
                <Checkbox
                  checked={allPageSelected}
                  onCheckedChange={handleSelectAll}
                  aria-label="Select all"
                  className={somePageSelected ? "data-[state=checked]:bg-primary/50" : ""}
                />
              </TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Date of Birth</TableHead>
              <TableHead>ID Card</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Institution</TableHead>
              <TableHead>Function</TableHead>
              <TableHead>City</TableHead>
              <TableHead>AI Score</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedSponsorships.map((sponsorship) => (
              <TableRow
                key={sponsorship.id}
                className="cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => onViewDetails(sponsorship)}
              >
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <Checkbox
                    checked={selectedIds.includes(sponsorship.id)}
                    onCheckedChange={handleSelectOne(sponsorship.id)}
                    aria-label={`Select ${sponsorship.participant.nom}`}
                  />
                </TableCell>
                <TableCell className="font-medium">
                  {sponsorship.participant.prenom} {sponsorship.participant.nom}
                </TableCell>
                <TableCell>
                  {sponsorship.participant.dateOfBirth || <span className="text-muted-foreground">-</span>}
                </TableCell>
                <TableCell className="font-mono text-sm">
                  {sponsorship.participant.identityCard || <span className="text-muted-foreground">-</span>}
                </TableCell>
                <TableCell className="text-sm">
                  {sponsorship.participant.email || <span className="text-muted-foreground">-</span>}
                </TableCell>
                <TableCell className="text-sm whitespace-nowrap">
                  {sponsorship.participant.telephone || <span className="text-muted-foreground">-</span>}
                </TableCell>
                <TableCell className="text-sm">
                  {sponsorship.participant.institution || <span className="text-muted-foreground">-</span>}
                </TableCell>
                <TableCell className="text-sm">
                  {sponsorship.participant.fonction || <span className="text-muted-foreground">-</span>}
                </TableCell>
                <TableCell className="text-sm">
                  {sponsorship.participant.ville || <span className="text-muted-foreground">-</span>}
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
        <div className="flex items-center justify-between p-4 border rounded-lg bg-card">
          <div className="text-sm text-muted-foreground">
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
