import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import EditProfileModal from "./edit-profile-modal";

export default function CoupleProfile() {
  const [coupleData, setCoupleData] = useState({
    partner1: "Pessoa 1",
    partner2: "Pessoa 2",
    relationshipStart: new Date().toISOString().split('T')[0],
    anniversary: new Date().toISOString().split('T')[0],
    photo: "/couple-photo.jpg",
    bio: ""
  });

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const handleSaveProfile = (newData: any) => {
    // Converter os dados do modal para a estrutura do casal
    const updatedData = {
      ...coupleData,
      partner1: newData.person1Name || newData.partner1,
      partner2: newData.person2Name || newData.partner2,
      relationshipStart: newData.relationshipStart || coupleData.relationshipStart,
      bio: newData.bio || coupleData.bio
    };
    setCoupleData(updatedData);
    // Aqui você pode adicionar lógica para salvar no backend
    console.log("Perfil atualizado:", updatedData);
  };

  const calculateDaysTogether = () => {
    const start = new Date(coupleData.relationshipStart);
    const today = new Date();
    const diffTime = Math.abs(today.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getNextAnniversary = () => {
    if (!coupleData.anniversary) return 0;
    const anniversary = new Date(coupleData.anniversary);
    const today = new Date();
    const thisYear = today.getFullYear();

    // Definir a data do aniversário para este ano
    const nextAnniversary = new Date(thisYear, anniversary.getMonth(), anniversary.getDate());

    // Se já passou este ano, usar o próximo ano
    if (nextAnniversary < today) {
      nextAnniversary.setFullYear(thisYear + 1);
    }

    const diffTime = Math.abs(nextAnniversary.getTime() - today.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  return (
    <Card className="mb-6 glass-card border-white/20 shadow-2xl hover-lift">
      <CardHeader className="text-center pb-2 relative">
        <div className="floating-decoration" style={{ top: '10%', right: '15%', width: '20px', height: '20px', animationDelay: '2s' }} />
        <div className="flex items-center justify-center space-x-2 mb-2">
          <div className="w-12 h-12 rounded-full flex items-center justify-center logo-pulse" style={{ background: 'var(--gradient-primary)' }}>
            <i className="fas fa-heart text-white text-xl"></i>
          </div>
        </div>
        <CardTitle className="text-lg text-white">
          {coupleData.partner1} & {coupleData.partner2}
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0 relative">
        <div className="grid grid-cols-2 gap-4 text-center mb-4">
          <div className="glass-card rounded-2xl p-4 border border-white/20">
            <div className="text-2xl font-bold text-white">{calculateDaysTogether()}</div>
            <div className="text-xs text-white/80">Dias juntos</div>
          </div>
          <div className="glass-card rounded-2xl p-4 border border-white/20">
            <div className="text-2xl font-bold text-white">{getNextAnniversary()}</div>
            <div className="text-xs text-white/80">Dias para aniversário</div>
          </div>
        </div>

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
            bio: coupleData.bio
          }}
          onSave={handleSaveProfile}
        />
      </CardContent>
    </Card>
  );
}