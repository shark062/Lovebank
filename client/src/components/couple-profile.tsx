import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import EditProfileModal from "./edit-profile-modal";
import { getCurrentUser, api, saveLocalUser } from "@/lib/api";
import { apiRequest } from "@/lib/queryClient";
import { useAppearance } from "@/hooks/use-appearance";
import { useProfilePhoto } from "@/lib/profile-photo";
import { notifyCoupleUpdated } from "@/lib/appearance";

type CoupleData = {
  partner1: string;
  partner2: string;
  relationshipStart: string;
  anniversary: string;
  bio: string;
};

function loadCoupleData(userId: string | undefined, userName: string, partnerName: string | undefined): CoupleData {
  const fallback: CoupleData = {
    partner1: userName || "Você",
    partner2: partnerName || "Parceiro(a)",
    relationshipStart: "",
    anniversary: "",
    bio: "",
  };
  if (!userId) return fallback;
  try {
    const raw = localStorage.getItem(`lovebank:couple-profile:${userId}`);
    if (!raw) return fallback;
    const saved = JSON.parse(raw) as Partial<CoupleData>;
    return { ...fallback, ...saved };
  } catch {
    return fallback;
  }
}

export default function CoupleProfile() {
  const currentUser = getCurrentUser();
  const { coupleName, setCoupleName, coupleDisplayName } = useAppearance();
  const { photo: myPhoto } = useProfilePhoto();
  // Foto do parceiro(a): vem do casal no servidor (/api/couples/me).
  const [partnerPhoto, setPartnerPhoto] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    apiRequest("GET", "/api/couples/me")
      .then((res) => res.json())
      .then((couple) => {
        if (cancelled || !couple?.members) return;
        const other = couple.members.find((m: { id: string }) => m.id !== currentUser?.id);
        if (other?.profilePhoto) setPartnerPhoto(other.profilePhoto);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [currentUser?.id]);
  const [coupleData, setCoupleData] = useState<CoupleData>(() =>
    loadCoupleData(currentUser?.id, currentUser?.name ?? "", currentUser?.partnerName ?? undefined),
  );

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const handleSaveProfile = (newData: any) => {
    const updatedData: CoupleData = {
      ...coupleData,
      partner1: newData.person1Name || newData.partner1 || coupleData.partner1,
      partner2: newData.person2Name || newData.partner2 || coupleData.partner2,
      relationshipStart: newData.relationshipStart || coupleData.relationshipStart,
      // O aniversário usa o mesmo dia/mês do início do relacionamento
      anniversary: newData.relationshipStart || coupleData.anniversary,
      bio: newData.bio ?? coupleData.bio,
    };
    setCoupleData(updatedData);
    // Persiste por usuário (sem campo no banco para isso hoje)
    if (currentUser?.id) {
      try {
        localStorage.setItem(`lovebank:couple-profile:${currentUser.id}`, JSON.stringify(updatedData));
      } catch {
        // localStorage indisponível: mantém só em memória
      }
    }
    // Nome do casal (exibição) editado no modal
    if (typeof newData.coupleName === "string") {
      setCoupleName(newData.coupleName);
    }
    // Nomes reais também vão para o servidor (name / partnerName) e para o
    // usuário salvo localmente, para aparecerem no app todo.
    api
      .updateUserSettings({ name: updatedData.partner1, partnerName: updatedData.partner2 || null })
      .catch(() => {});
    saveLocalUser({ name: updatedData.partner1, partnerName: updatedData.partner2 });
    notifyCoupleUpdated();
  };

  const calculateDaysTogether = () => {
    if (!coupleData.relationshipStart) return 0;
    const start = new Date(coupleData.relationshipStart + "T00:00:00");
    const today = new Date();
    if (isNaN(start.getTime()) || start > today) return 0;
    const diffTime = today.getTime() - start.getTime();
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  };

  const getNextAnniversary = () => {
    if (!coupleData.anniversary) return null;
    const anniversary = new Date(coupleData.anniversary + "T00:00:00");
    if (isNaN(anniversary.getTime())) return null;
    const today = new Date();
    const thisYear = today.getFullYear();
    const nextAnniversary = new Date(thisYear, anniversary.getMonth(), anniversary.getDate());
    if (nextAnniversary < today) {
      nextAnniversary.setFullYear(thisYear + 1);
    }
    const diffTime = nextAnniversary.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const daysTogether = calculateDaysTogether();
  const nextAnniversary = getNextAnniversary();

  return (
    <Card className="mb-6 glass-card border-white/20 shadow-2xl hover-lift">
      <CardHeader className="text-center pb-2 relative">
        <div className="floating-decoration" style={{ top: '10%', right: '15%', width: '20px', height: '20px', animationDelay: '2s' }} />
        {/* Fotos do casal: a sua e a do parceiro(a). Sem foto, a inicial
            do nome no gradiente do tema; sem casal, só o coração. */}
        <div className="flex items-center justify-center mb-2">
          {myPhoto ? (
            <img src={myPhoto} alt={coupleData.partner1} className="w-12 h-12 rounded-full object-cover ring-2 ring-white/40" data-testid="couple-photo-me" />
          ) : (
            <div className="w-12 h-12 rounded-full flex items-center justify-center text-white text-xl font-bold ring-2 ring-white/40" style={{ background: 'var(--gradient-primary)' }}>
              {coupleData.partner1.trim().charAt(0).toUpperCase() || "?"}
            </div>
          )}
          {partnerPhoto ? (
            <img src={partnerPhoto} alt={coupleData.partner2} className="w-12 h-12 rounded-full object-cover ring-2 ring-white/40 -ml-3" data-testid="couple-photo-partner" />
          ) : (
            <div className="w-12 h-12 rounded-full flex items-center justify-center text-white text-xl font-bold ring-2 ring-white/40 -ml-3" style={{ background: 'var(--gradient-secondary)' }}>
              {coupleData.partner2.trim().charAt(0).toUpperCase() || "?"}
            </div>
          )}
        </div>
        <CardTitle className="text-lg text-white">
          {coupleDisplayName}
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0 relative">
        <div className="grid grid-cols-2 gap-4 text-center mb-4">
          <div className="glass-card rounded-2xl p-4 border border-white/20">
            <div className="text-2xl font-bold text-white">
              {coupleData.relationshipStart ? daysTogether : "—"}
            </div>
            <div className="text-xs text-white/80">Dias juntos</div>
          </div>
          <div className="glass-card rounded-2xl p-4 border border-white/20">
            <div className="text-2xl font-bold text-white">
              {nextAnniversary === null ? "—" : nextAnniversary}
            </div>
            <div className="text-xs text-white/80">Dias para aniversário</div>
          </div>
        </div>

        {!coupleData.relationshipStart && (
          <p className="text-center text-sm text-white/70 mb-2">
            Adicione a data do relacionamento em “Editar Perfil” para ver os dias juntos.
          </p>
        )}

        {coupleData.bio && (
          <div className="text-center">
            <p className="text-sm text-white/90 italic leading-relaxed">
              "{coupleData.bio}"
            </p>
          </div>
        )}

        <div className="mt-4 text-center">
          <Button 
            className="btn-primary text-sm border border-black/10 shadow-lg" 
            size="sm"
            onClick={() => setIsEditModalOpen(true)}
          >
            <i className="fas fa-edit mr-2"></i>
            Editar Perfil
          </Button>
        </div>

        <EditProfileModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          profileData={{
            person1Name: coupleData.partner1,
            person2Name: coupleData.partner2,
            relationshipStart: coupleData.relationshipStart,
            bio: coupleData.bio,
            coupleName,
          }}
          onSave={handleSaveProfile}
        />
      </CardContent>
    </Card>
  );
}
