
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentProfile: {
    partner1: string;
    partner2: string;
    relationshipStart: string;
    anniversary: string;
    bio?: string;
  };
  onSave: (profile: any) => void;
}

export default function EditProfileModal({ isOpen, onClose, currentProfile, onSave }: EditProfileModalProps) {
  const [formData, setFormData] = useState({
    partner1: currentProfile.partner1,
    partner2: currentProfile.partner2,
    relationshipStart: currentProfile.relationshipStart,
    anniversary: currentProfile.anniversary,
    bio: currentProfile.bio || ""
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.partner1.trim()) {
      newErrors.partner1 = "Nome do primeiro parceiro é obrigatório";
    }
    
    if (!formData.partner2.trim()) {
      newErrors.partner2 = "Nome do segundo parceiro é obrigatório";
    }
    
    if (!formData.relationshipStart) {
      newErrors.relationshipStart = "Data de início do relacionamento é obrigatória";
    }
    
    if (!formData.anniversary) {
      newErrors.anniversary = "Data de aniversário é obrigatória";
    }
    
    if (new Date(formData.relationshipStart) > new Date(formData.anniversary)) {
      newErrors.anniversary = "Data de aniversário deve ser posterior ao início do relacionamento";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (validateForm()) {
      onSave(formData);
      onClose();
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: "" }));
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <i className="fas fa-heart text-primary"></i>
            <span>Editar Perfil do Casal</span>
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="partner1">Primeiro Parceiro</Label>
              <Input
                id="partner1"
                value={formData.partner1}
                onChange={(e) => handleInputChange("partner1", e.target.value)}
                className={errors.partner1 ? "border-destructive" : ""}
                placeholder="Nome do parceiro"
              />
              {errors.partner1 && (
                <p className="text-sm text-destructive mt-1">{errors.partner1}</p>
              )}
            </div>
            
            <div>
              <Label htmlFor="partner2">Segundo Parceiro</Label>
              <Input
                id="partner2"
                value={formData.partner2}
                onChange={(e) => handleInputChange("partner2", e.target.value)}
                className={errors.partner2 ? "border-destructive" : ""}
                placeholder="Nome do parceiro"
              />
              {errors.partner2 && (
                <p className="text-sm text-destructive mt-1">{errors.partner2}</p>
              )}
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="relationshipStart">Início do Relacionamento</Label>
              <Input
                id="relationshipStart"
                type="date"
                value={formData.relationshipStart}
                onChange={(e) => handleInputChange("relationshipStart", e.target.value)}
                className={errors.relationshipStart ? "border-destructive" : ""}
              />
              {errors.relationshipStart && (
                <p className="text-sm text-destructive mt-1">{errors.relationshipStart}</p>
              )}
            </div>
            
            <div>
              <Label htmlFor="anniversary">Data de Aniversário</Label>
              <Input
                id="anniversary"
                type="date"
                value={formData.anniversary}
                onChange={(e) => handleInputChange("anniversary", e.target.value)}
                className={errors.anniversary ? "border-destructive" : ""}
              />
              {errors.anniversary && (
                <p className="text-sm text-destructive mt-1">{errors.anniversary}</p>
              )}
            </div>
          </div>
          
          <div>
            <Label htmlFor="bio">Biografia do Casal (Opcional)</Label>
            <Textarea
              id="bio"
              value={formData.bio}
              onChange={(e) => handleInputChange("bio", e.target.value)}
              placeholder="Conte um pouco sobre vocês..."
              rows={3}
            />
          </div>
          
          <div className="flex justify-end space-x-2 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit">
              <i className="fas fa-save mr-2"></i>
              Salvar Alterações
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
