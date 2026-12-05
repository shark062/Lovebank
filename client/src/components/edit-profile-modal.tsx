import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Save, X } from "lucide-react";

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profileData: {
    person1Name: string;
    person2Name: string;
    relationshipStart: string;
    bio: string;
    coupleName?: string;
  };
  onSave: (data: any) => void;
}

export default function EditProfileModal({ 
  isOpen, 
  onClose, 
  profileData, 
  onSave 
}: EditProfileModalProps) {
  const [formData, setFormData] = useState(() => ({
    person1Name: profileData?.person1Name || '',
    person2Name: profileData?.person2Name || '',
    relationshipStart: profileData?.relationshipStart || '',
    bio: profileData?.bio || '',
    coupleName: profileData?.coupleName || '',
  }));

  // Atualizar formData quando profileData mudar
  useEffect(() => {
    if (profileData) {
      setFormData({
        person1Name: profileData.person1Name || '',
        person2Name: profileData.person2Name || '',
        relationshipStart: profileData.relationshipStart || '',
        bio: profileData.bio || '',
        coupleName: profileData.coupleName || '',
      });
    }
  }, [profileData]);

  const handleSave = () => {
    onSave(formData);
    onClose();
  };

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-white border border-gray-200 shadow-lg">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-gray-900">
            Editar Perfil do Casal
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="coupleName" className="text-sm font-medium text-gray-700">
              Nome do casal (como aparece no app)
            </Label>
            <Input
              id="coupleName"
              value={formData.coupleName}
              onChange={(e) => handleChange('coupleName', e.target.value)}
              className="bg-white border-gray-300"
              placeholder="Ex.: Alex & Maria"
              maxLength={60}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="person1Name" className="text-sm font-medium text-gray-700">
              Nome da Pessoa 1
            </Label>
            <Input
              id="person1Name"
              value={formData.person1Name}
              onChange={(e) => handleChange('person1Name', e.target.value)}
              className="bg-white border-gray-300"
              placeholder="Digite o nome..."
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="person2Name" className="text-sm font-medium text-gray-700">
              Nome da Pessoa 2
            </Label>
            <Input
              id="person2Name"
              value={formData.person2Name}
              onChange={(e) => handleChange('person2Name', e.target.value)}
              className="bg-white border-gray-300"
              placeholder="Digite o nome..."
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="relationshipStart" className="text-sm font-medium text-gray-700">
              Data do Relacionamento
            </Label>
            <Input
              id="relationshipStart"
              type="date"
              value={formData.relationshipStart}
              onChange={(e) => handleChange('relationshipStart', e.target.value)}
              className="bg-white border-gray-300"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="bio" className="text-sm font-medium text-gray-700">
              Biografia do Casal
            </Label>
            <Textarea
              id="bio"
              value={formData.bio}
              onChange={(e) => handleChange('bio', e.target.value)}
              className="bg-white border-gray-300 min-h-[100px]"
              placeholder="Conte um pouco sobre vocês..."
            />
          </div>
        </div>

        <div className="flex justify-end space-x-2 pt-4">
          <Button 
            variant="outline" 
            onClick={onClose}
            className="bg-white border-gray-300 hover:bg-gray-50"
          >
            <X className="w-4 h-4 mr-2" />
            Cancelar
          </Button>
          <Button 
            onClick={handleSave}
            className="bg-pink-500 hover:bg-pink-600 text-white"
          >
            <Save className="w-4 h-4 mr-2" />
            Salvar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}