import { Flag } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ReportForm } from './ReportForm';

export function ReportGarden({ memorialId }: { memorialId: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="ghost"
        size="small"
        className="text-muted-foreground"
        onClick={() => setOpen(true)}
        data-report-garden=""
      >
        <Flag className="size-4" aria-hidden="true" />
        {t('memorial.report.garden')}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>{t('memorial.report.titles.memorial')}</DialogTitle>
          </DialogHeader>
          <ReportForm
            target="memorial"
            targetId={memorialId}
            titled={false}
            onDone={() => setOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
