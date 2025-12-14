
import React, { useState, useEffect, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, Loader2 } from "lucide-react";
import { User, UserRole } from "@/contexts/types";
import { supabase } from "@/integrations/supabase/client";

interface EditUserDialogProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  editingUser: User | null;
  setEditingUser: (user: User | null) => void;
  onEditUser: (updates: any) => void;
}

export const EditUserDialog = React.memo(({
  isOpen,
  setIsOpen,
  editingUser,
  setEditingUser,
  onEditUser
}: EditUserDialogProps) => {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [canModifyRole, setCanModifyRole] = useState(false);
  const [securityWarning, setSecurityWarning] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Check permissions when dialog opens
  useEffect(() => {
    const checkPermissions = async () => {
      if (!isOpen || !editingUser) {
        return;
      }
      
      setIsLoading(true);
      setSecurityWarning('');
      
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          setIsLoading(false);
          return;
        }
        
        setCurrentUser(user);
        
        // Get current user's profile to check role
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single();
        
        // Only admins can modify roles, and they can't modify their own role
        const isAdmin = profile?.role === 'admin';
        const canModify = isAdmin && user.id !== editingUser.id;
        setCanModifyRole(canModify);
        
        // Set security warnings
        if (editingUser.role === 'admin' && user.id !== editingUser.id && isAdmin) {
          setSecurityWarning('Modifying admin roles requires special caution. This action will be logged.');
        } else if (user.id === editingUser.id) {
          setSecurityWarning('You cannot modify your own role to prevent account lockout.');
        } else if (!isAdmin) {
          setSecurityWarning('Only administrators can change user roles.');
        }
        
      } catch (error) {
        console.error('Error checking permissions:', error);
        setCanModifyRole(false);
      } finally {
        setIsLoading(false);
      }
    };

    if (isOpen) {
      checkPermissions();
    }
  }, [isOpen, editingUser?.id]);

  // Reset state when dialog closes
  useEffect(() => {
    if (!isOpen) {
      setCurrentUser(null);
      setCanModifyRole(false);
      setSecurityWarning('');
      setIsLoading(false);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  const handleRoleChange = useCallback((value: UserRole) => {
    if (!canModifyRole || !editingUser) return;
    
    if (currentUser?.id === editingUser.id && value === 'admin') {
      setSecurityWarning('Cannot grant admin privileges to yourself.');
      return;
    }
    
    setEditingUser({...editingUser, role: value});
    setSecurityWarning('');
  }, [canModifyRole, currentUser?.id, editingUser, setEditingUser]);

  const handleSave = useCallback(async () => {
    if (!editingUser || isSubmitting) return;

    // Validate required fields
    if (!editingUser.name?.trim() || !editingUser.email?.trim()) {
      setSecurityWarning('Name and email are required fields.');
      return;
    }

    setIsSubmitting(true);
    setSecurityWarning('');

    try {
      // Prepare updates object
      const updates: any = {
        name: editingUser.name.trim(),
        email: editingUser.email.trim().toLowerCase()
      };

      // Only include role if user can modify roles
      if (canModifyRole) {
        updates.role = editingUser.role;
      }

      await onEditUser(updates);
      
      // Close dialog on success
      setIsOpen(false);
    } catch (error) {
      console.error('Error saving user:', error);
      setSecurityWarning('Error saving user changes. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }, [editingUser, canModifyRole, onEditUser, isSubmitting, setIsOpen]);

  const handleClose = useCallback(() => {
    if (!isSubmitting) {
      setIsOpen(false);
    }
  }, [isSubmitting, setIsOpen]);

  const handleNameChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (editingUser) {
      setEditingUser({...editingUser, name: e.target.value});
    }
  }, [editingUser, setEditingUser]);

  const handleEmailChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (editingUser) {
      setEditingUser({...editingUser, email: e.target.value});
    }
  }, [editingUser, setEditingUser]);

  if (isLoading) {
    return (
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Usuario</DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Editar Usuario</DialogTitle>
        </DialogHeader>
        {editingUser && (
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-name">Nombre Completo *</Label>
              <Input
                id="edit-name"
                value={editingUser.name}
                onChange={handleNameChange}
                disabled={isSubmitting}
              />
            </div>
            
            <div>
              <Label htmlFor="edit-email">Email *</Label>
              <Input
                id="edit-email"
                type="email"
                value={editingUser.email}
                onChange={handleEmailChange}
                disabled={isSubmitting}
              />
            </div>

            <div>
              <Label htmlFor="edit-role">Rol</Label>
              <Select 
                value={editingUser.role} 
                onValueChange={handleRoleChange}
                disabled={!canModifyRole || isSubmitting}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="student">Estudiante</SelectItem>
                  <SelectItem value="instructor">Instructor</SelectItem>
                  <SelectItem value="admin">Administrador</SelectItem>
                </SelectContent>
              </Select>
              {!canModifyRole && (
                <p className="text-sm text-muted-foreground mt-1">
                  No tienes permisos para cambiar roles de usuario
                </p>
              )}
            </div>

            {securityWarning && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>{securityWarning}</AlertDescription>
              </Alert>
            )}
            
            <div className="flex gap-2 pt-4">
              <Button 
                variant="outline" 
                onClick={handleClose}
                className="flex-1"
                disabled={isSubmitting}
              >
                Cancelar
              </Button>
              <Button 
                onClick={handleSave} 
                className="flex-1"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Actualizando...
                  </>
                ) : (
                  'Actualizar Usuario'
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
});

EditUserDialog.displayName = 'EditUserDialog';
