import { useState } from 'react';
import { Bookmark, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { FlatmateCard } from '@/components/flatmate/FlatmateCard';
import { FlatmateDetailDialog } from '@/components/flatmate/FlatmateDetailDialog';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PropertyCard } from '@/components/property/PropertyCard';
import { PropertyDetailDialog } from '@/components/property/PropertyDetailDialog';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ENV_CONFIG } from '@/constants/env';
import { ROUTES } from '@/constants/routes';
import { useSavedItems } from '@/hooks/useSavedItems';
import { FIXTURE_FLATMATES, FIXTURE_PROPERTIES } from '@/services/api/fixtures';
import type { FlatmateCandidate, PropertyListing } from '@/types/domain';

export default function SavedPage() {
  const navigate = useNavigate();
  const {
    savedPropertyIds,
    savedFlatmateIds,
    toggleSavedProperty,
    toggleSavedFlatmate,
    clearAllSaved,
  } = useSavedItems();

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState<PropertyListing | null>(null);
  const [selectedCandidate, setSelectedCandidate] = useState<FlatmateCandidate | null>(null);

  const savedProperties = ENV_CONFIG.developmentMockMode
    ? FIXTURE_PROPERTIES.filter((p) => savedPropertyIds.includes(p.id))
    : [];
  const savedFlatmates = ENV_CONFIG.developmentMockMode
    ? FIXTURE_FLATMATES.filter((f) => savedFlatmateIds.includes(f.id))
    : [];
  const totalSaved = savedProperties.length + savedFlatmates.length;

  return (
    <DashboardLayout
      title="Saved Properties & Flatmates"
      subtitle="Items bookmarked during your Phase 1 browser session."
      breadcrumbCurrent="Saved Items"
      headerAction={
        totalSaved > 0 ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setConfirmClearOpen(true)}
          >
            <Trash2 className="h-4 w-4" />
            Clear all
          </Button>
        ) : undefined
      }
    >
      <Tabs defaultValue="properties">
        <TabsList>
          <TabsTrigger value="properties">
            Properties ({savedProperties.length})
          </TabsTrigger>
          <TabsTrigger value="flatmates">
            Flatmates ({savedFlatmates.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="properties">
          {savedProperties.length === 0 ? (
            <EmptyState
              icon={Bookmark}
              title="No saved properties yet"
              description="Bookmark sample listings while browsing Explore Accommodation to shortlist them here."
              actionLabel="Explore Accommodation"
              onAction={() => navigate(ROUTES.EXPLORE)}
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {savedProperties.map((property) => (
                <PropertyCard
                  key={property.id}
                  property={property}
                  isSaved
                  onToggleSave={toggleSavedProperty}
                  onSelect={setSelectedProperty}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="flatmates">
          {savedFlatmates.length === 0 ? (
            <EmptyState
              icon={Bookmark}
              title="No saved flatmate profiles yet"
              description="Bookmark candidate profiles on the Flatmate Discovery page to compare them later."
              actionLabel="Find Flatmates"
              onAction={() => navigate(ROUTES.FLATMATE_DISCOVERY)}
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {savedFlatmates.map((candidate) => (
                <FlatmateCard
                  key={candidate.id}
                  candidate={candidate}
                  isSaved
                  onToggleSave={toggleSavedFlatmate}
                  onSelect={setSelectedCandidate}
                />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={confirmClearOpen}
        onOpenChange={setConfirmClearOpen}
        title="Clear all saved items?"
        description="This removes all bookmarked sample properties and flatmate profiles from local browser storage."
        confirmLabel="Clear saved items"
        destructive
        onConfirm={clearAllSaved}
      />

      <PropertyDetailDialog
        property={selectedProperty}
        open={Boolean(selectedProperty)}
        onOpenChange={(open) => {
          if (!open) setSelectedProperty(null);
        }}
        isSaved={selectedProperty ? savedPropertyIds.includes(selectedProperty.id) : false}
        onToggleSave={toggleSavedProperty}
      />

      <FlatmateDetailDialog
        candidate={selectedCandidate}
        open={Boolean(selectedCandidate)}
        onOpenChange={(open) => {
          if (!open) setSelectedCandidate(null);
        }}
        isSaved={selectedCandidate ? savedFlatmateIds.includes(selectedCandidate.id) : false}
        onToggleSave={toggleSavedFlatmate}
      />
    </DashboardLayout>
  );
}
