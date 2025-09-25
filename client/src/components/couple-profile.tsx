import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import EditProfileModal from "./edit-profile-modal";

export default function CoupleProfile() {
  const [coupleData, setCoupleData] = useState({
    partner1: "Maria",
    partner2: "João",
    relationshipStart: "2020-02-14",
    anniversary: "2022-06-15",
    photo: "/couple-photo.jpg",
    bio: "Um casal apaixonado construindo o futuro juntos! 💕"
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
    const anniversary = new Date(coupleData.anniversary);
    const currentYear = new Date().getFullYear();
    anniversary.setFullYear(currentYear);

    if (anniversary < new Date()) {
      anniversary.setFullYear(currentYear + 1);
    }

    const diffTime = anniversary.getTime() - new Date().getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  return (
    <Card className="mb-6 bg-gradient-to-r from-pink-50 to-purple-50 border-2 border-black/10 shadow-lg">
      <CardHeader className="text-center pb-2">
        <div className="flex items-center justify-center space-x-2 mb-2">
          <div className="w-12 h-12 bg-gradient-to-r from-pink-400 to-purple-400 rounded-full flex items-center justify-center border-2 border-black/20 shadow-md">
            <i className="fas fa-heart text-white text-xl"></i>
          </div>
        </div>
        <CardTitle className="text-lg text-primary">
          {coupleData.partner1} & {coupleData.partner2}
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="grid grid-cols-2 gap-4 text-center">
          <div className="bg-gray-50 rounded-lg p-3 border border-black/10 shadow-sm">
            <div className="text-2xl font-bold text-primary">{calculateDaysTogether()}</div>
            <div className="text-xs text-black/70 font-medium">Dias juntos</div>
          </div>
          <div className="bg-gray-50 rounded-lg p-3 border border-black/10 shadow-sm">
            <div className="text-2xl font-bold text-secondary">{getNextAnniversary()}</div>
            <div className="text-xs text-black/70 font-medium">Dias para aniversário</div>
          </div>
        </div>

        {coupleData.bio && (
          <div className="mt-3 text-center">
            <p className="text-xs text-muted-foreground italic">{coupleData.bio}</p>
          </div>
        )}

        <div className="mt-4 text-center">
          <Button 
            variant="outline" 
            size="sm" 
            className="text-xs"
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