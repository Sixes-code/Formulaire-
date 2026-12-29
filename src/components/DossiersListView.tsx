import { Download, Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { exportCandidatesToCsv } from '../lib/candidatesService';
import { CandidateRecord } from '../types/interview';

interface DossiersListViewProps {
  candidates: CandidateRecord[];
  isLoading: boolean;
  error: string | null;
  isSignedIn: boolean;
  onSignIn: () => void;
  onOpenCandidate: (candidate: CandidateRecord) => void;
  onNewInterview: () => void;
  onRetry: () => void;
}

type SortValue = 'recent' | 'name_asc';

export function DossiersListView({
  candidates,
  isLoading,
  error,
  isSignedIn,
  onSignIn,
  onOpenCandidate,
  onNewInterview,
  onRetry,
}: DossiersListViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortValue>('recent');

  const filteredCandidates = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    const filtered = candidates.filter((c) => {
      if (!term) return true;
      return (
        c.fullName.toLowerCase().includes(term) ||
        c.desiredRole.toLowerCase().includes(term) ||
        (c.identity?.address ?? '').toLowerCase().includes(term)
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'name_asc') {
        return a.fullName.localeCompare(b.fullName, 'fr');
      }
      const ta = a.updatedAt ? a.updatedAt.getTime() : 0;
      const tb = b.updatedAt ? b.updatedAt.getTime() : 0;
      return tb - ta;
    });
  }, [candidates, searchQuery, sortBy]);

  if (!isSignedIn) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-lg mx-auto bg-white border border-[#E5E7EB] rounded-lg p-8 sm:p-10 text-center">
          <h1 className="font-display text-3xl font-medium tracking-tight text-[#111827]">
            Réponses enregistrées
          </h1>
          <p className="mt-3 text-sm text-[#4B5563] leading-relaxed">
            Connectez-vous avec votre compte Google pour consulter vos formulaires enregistrés, les imprimer ou les exporter en CSV.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={onSignIn}
              className="w-full sm:w-auto px-5 py-2.5 text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322E] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              Se connecter avec Google
            </button>
            <button
              type="button"
              onClick={onNewInterview}
              className="w-full sm:w-auto px-5 py-2.5 text-sm font-medium text-[#374151] bg-white border border-[#D1D5DB] hover:bg-[#F3F4F6] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              Remplir le formulaire
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E5E7EB]">
        <div>
          <p className="text-xs text-[#6B7280] mb-1.5 tabular-nums">
            {candidates.length} {candidates.length > 1 ? 'formulaires enregistrés' : 'formulaire enregistré'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-[#111827]">
            Réponses reçues
          </h1>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {candidates.length > 0 && (
            <button
              type="button"
              onClick={() => exportCandidatesToCsv(filteredCandidates)}
              disabled={filteredCandidates.length === 0}
              className="px-4 py-2 text-sm font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F3F4F6] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Exporter CSV</span>
            </button>
          )}
          <button
            type="button"
            onClick={onNewInterview}
            className="px-4 py-2 text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322E] rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Nouveau formulaire</span>
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher un candidat ou poste…"
            className="w-full sm:w-[280px] pl-9 pr-3.5 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] bg-white border border-[#D1D5DB] rounded-md focus:outline-none focus:border-[#16423C] focus:ring-2 focus:ring-[#16423C]/15"
          />
        </div>

        <select
          aria-label="Trier les formulaires"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortValue)}
          className="px-3 py-2 text-sm text-[#111827] bg-white border border-[#D1D5DB] rounded-md focus:outline-none focus:border-[#16423C]"
        >
          <option value="recent">Plus récents</option>
          <option value="name_asc">Nom (A–Z)</option>
        </select>
      </div>

      {/* Table / states */}
      <div className="mt-5 bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
        {isLoading ? (
          <div className="divide-y divide-[#E5E7EB]">
            {[1, 2, 3].map((row) => (
              <div key={row} className="px-6 py-4 flex items-center justify-between gap-4 animate-pulse">
                <div className="space-y-2 flex-1">
                  <div className="h-4 bg-[#E5E7EB] rounded w-48" />
                  <div className="h-3 bg-[#F3F4F6] rounded w-32" />
                </div>
                <div className="h-4 bg-[#E5E7EB] rounded w-20" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-[#B91C1C] mb-4">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="px-4 py-2 text-sm font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F3F4F6] cursor-pointer"
            >
              Réessayer
            </button>
          </div>
        ) : candidates.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <h2 className="font-display text-2xl font-medium text-[#111827]">
              Aucune réponse enregistrée
            </h2>
            <p className="mt-2 text-sm text-[#4B5563] max-w-md mx-auto leading-relaxed">
              Remplissez le formulaire et validez-le pour retrouver les candidatures ici.
            </p>
            <button
              type="button"
              onClick={onNewInterview}
              className="mt-6 px-5 py-2.5 text-sm font-medium text-white bg-[#16423C] hover:bg-[#10322E] rounded-md transition-colors cursor-pointer"
            >
              Ouvrir le formulaire
            </button>
          </div>
        ) : filteredCandidates.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-[#4B5563]">
              Aucun candidat ne correspond à votre recherche.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F8F8F6] text-xs font-semibold text-[#4B5563]">
                  <th className="py-3 px-5 sm:px-6">Candidat</th>
                  <th className="py-3 px-4 hidden md:table-cell">Poste recherché</th>
                  <th className="py-3 px-4 hidden sm:table-cell">Disponibilité</th>
                  <th className="py-3 px-5 sm:px-6 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {filteredCandidates.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => onOpenCandidate(c)}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onOpenCandidate(c);
                      }
                    }}
                    className="hover:bg-[#F8F8F6] focus:bg-[#F8F8F6] focus:outline-none transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-5 sm:px-6">
                      <div className="text-sm font-semibold text-[#111827]">
                        {c.fullName}
                      </div>
                      <div className="text-xs text-[#6B7280] md:hidden mt-0.5">
                        {c.desiredRole || 'Poste non précisé'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-sm text-[#374151] hidden md:table-cell">
                      {c.desiredRole || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-sm text-[#4B5563] hidden sm:table-cell">
                      {c.availability?.availableImmediately || '—'}
                    </td>
                    <td className="py-3.5 px-5 sm:px-6 text-right text-xs font-mono tabular-nums text-[#6B7280] whitespace-nowrap">
                      {c.updatedAt
                        ? c.updatedAt.toLocaleDateString('fr-FR', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                          })
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
