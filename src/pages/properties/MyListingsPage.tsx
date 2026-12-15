import { useState } from 'react';
import { Building, Plus } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export default function MyListingsPage() {
  const [draftOpen, setDraftOpen] = useState(false);

  return (
    <DashboardLayout
      title="My Listings"
      subtitle="Owner property management shell. Listing creation and photo uploads connect to FastAPI & Supabase Storage in Phase 2."
      breadcrumbCurrent="My Listings"
      headerAction={
        <Button size="sm" variant="primary" onClick={() => setDraftOpen(true)}>
          <Plus className="h-4 w-4" />
          New listing shell
        </Button>
      }
    >
      <EmptyState
        icon={Building}
        title="No owner listings published in Phase 1"
        description="Once authenticated with Supabase Auth in Phase 2, property owners will publish rooms, upload photos to Supabase Storage, and track verification status here."
        actionLabel="Preview listing workflow"
        onAction={() => setDraftOpen(true)}
      />

      <Dialog open={draftOpen} onOpenChange={setDraftOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Owner Listing Workflow (Phase 2)</DialogTitle>
            <DialogDescription>
              Listing creation requires an authenticated owner session, FastAPI validation
              (<span className="font-mono text-xs">POST /api/v1/properties</span>), and Supabase
              Storage media buckets.
            </DialogDescription>
          </DialogHeader>
          <p className="text-sm text-slate-600">
            In Phase 1, browse sample property structures on the Explore page to review the
            supported fields (category, furnishing, monthly rent, deposit, and amenities).
          </p>
          <DialogFooter>
            <Button variant="default" onClick={() => setDraftOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
