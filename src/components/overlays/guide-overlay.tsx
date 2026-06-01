import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  BookOpenIcon,
  CompassIcon,
  EyeIcon,
  PlayIcon,
  Rotate3dIcon,
} from "lucide-react";

interface GuideOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

export function GuideOverlay({ isOpen, onClose }: GuideOverlayProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2 text-primary">
            <BookOpenIcon className="size-5" />
            <DialogTitle className="text-xl">Panduan Penggunaan</DialogTitle>
          </div>
          <DialogDescription>
            Pelajari cara menjelajahi tata surya dalam 3D dan Augmented Reality (AR).
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-6 py-4">
          {/* Step 1: AR Mode Placement */}
          <div className="flex gap-4">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <CompassIcon className="size-4" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-medium leading-none">1. Menempatkan Model di AR</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Aktifkan mode AR di perangkat Anda, lalu pindai permukaan datar (lantai atau meja) secara perlahan. Saat lingkaran penanda (reticle) muncul, ketuk layar untuk menempatkan sistem tata surya di ruangan Anda.
              </p>
            </div>
          </div>

          {/* Step 2: Controls & Gestures */}
          <div className="flex gap-4">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Rotate3dIcon className="size-4" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-medium leading-none">2. Navigasi Gestur 3D / AR</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Gunakan gerakan standar untuk menjelajah: seret satu jari untuk memutar sudut pandang (orbit), cubit (pinch) dengan dua jari untuk melakukan zoom in/out, dan seret dengan dua jari untuk menggeser (pan) posisi.
              </p>
            </div>
          </div>

          {/* Step 3: Interaction */}
          <div className="flex gap-4">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <EyeIcon className="size-4" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-medium leading-none">3. Informasi & Detail Planet</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Ketuk pada planet mana saja untuk menyorotnya. Panel informasi khusus akan muncul untuk menampilkan statistik orbit, struktur geologis, jarak, dan fakta-fakta menarik tentang planet tersebut.
              </p>
            </div>
          </div>

          {/* Step 4: Time Control */}
          <div className="flex gap-4">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <PlayIcon className="size-4" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-medium leading-none">4. Kontrol Simulasi & Kecepatan</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Gunakan panel kontrol di layar untuk menjeda atau mempercepat putaran orbit planet, mempermudah pengamatan keselarasan tata surya.
              </p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
