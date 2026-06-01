import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { InfoIcon, GlobeIcon, CpuIcon, AwardIcon } from "lucide-react";

interface AboutOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AboutOverlay({ isOpen, onClose }: AboutOverlayProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2 text-primary">
            <InfoIcon className="size-5" />
            <DialogTitle className="text-xl">Tentang Aplikasi</DialogTitle>
          </div>
          <DialogDescription>
            Solar System AR - Menghadirkan keajaiban alam semesta ke ruang fisik Anda.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-6 py-4">
          {/* Mission */}
          <div className="flex gap-4">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <GlobeIcon className="size-4" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-medium leading-none">Deskripsi Projek</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Solar System AR adalah aplikasi interaktif berbasis web yang memanfaatkan teknologi WebXR untuk mensimulasikan sistem tata surya kita dalam format 3D berkualitas tinggi dan Augmented Reality (AR). Proyek ini dirancang sebagai media edukasi sains modern.
              </p>
            </div>
          </div>

          {/* Tech Stack */}
          <div className="flex gap-4">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <CpuIcon className="size-4" />
            </div>
            <div className="space-y-1 w-full">
              <h4 className="text-sm font-medium leading-none">Teknologi yang Digunakan</h4>
              <ul className="text-sm text-muted-foreground leading-relaxed list-disc list-inside mt-2 space-y-1">
                <li>React 19 & TypeScript</li>
                <li>Vite Bundler</li>
                <li>Three.js & React Three Fiber (R3F)</li>
                <li>React Three XR (untuk dukungan AR)</li>
                <li>Tailwind CSS v4 & Shadcn UI</li>
                <li>Zustand (State Management)</li>
              </ul>
            </div>
          </div>

          {/* Data & Credits */}
          <div className="flex gap-4">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <AwardIcon className="size-4" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-medium leading-none">Sumber Data & Kredit</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Tekstur planet dan data orbital fisik diadaptasi dari dokumentasi publik **NASA Solar System Exploration**. Perhitungan orbit dan skala disederhanakan untuk pengalaman visual yang optimal.
              </p>
            </div>
          </div>
        </div>

        {/* Footer info */}
        <div className="mt-4 pt-4 border-t border-border flex justify-between items-center text-xs text-muted-foreground">
          <span>Versi Aplikasi: 1.0.0 (Beta)</span>
          <span>© 2026 Solar System AR</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
