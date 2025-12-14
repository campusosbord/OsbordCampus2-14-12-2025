
import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { OsbordLogo } from '@/components/OsbordLogo';
import { toast } from 'sonner';
import { authRateLimit } from '@/lib/rateLimiter';

export default function Auth() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPasswordReset, setShowPasswordReset] = useState(false);
  const [showNewPasswordForm, setShowNewPasswordForm] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);

  // Check for password recovery flow and session validity
  useEffect(() => {
    const checkPasswordResetFlow = async () => {
      console.log('Auth: Checking for password reset flow...');
      
      // Check URL parameters first
      const isReset = searchParams.get('reset') === 'true';
      const type = searchParams.get('type');
      
      // Check for errors in the hash fragment (like expired tokens)
      const hash = window.location.hash;
      const errorMatch = hash.match(/error=([^&]+)/);
      const errorCodeMatch = hash.match(/error_code=([^&]+)/);
      const errorDescriptionMatch = hash.match(/error_description=([^&]+)/);
      
      // Check for access tokens in hash (Supabase auth tokens)
      const accessTokenMatch = hash.match(/access_token=([^&]+)/);
      const refreshTokenMatch = hash.match(/refresh_token=([^&]+)/);
      
      console.log('Auth: URL analysis', { 
        isReset, 
        type, 
        hasError: !!errorMatch, 
        hasTokens: !!accessTokenMatch,
        hash: hash.substring(0, 50) + '...' // Log first 50 chars for debugging
      });
      
      // Handle errors first
      if (errorMatch && errorCodeMatch) {
        const errorCode = decodeURIComponent(errorCodeMatch[1]);
        const errorDescription = decodeURIComponent(errorDescriptionMatch?.[1] || '');
        
        console.log('Auth: Detected error in URL:', { errorCode, errorDescription });
        
        if (errorCode === 'otp_expired') {
          setError('El enlace de recuperación ha expirado. Por favor solicita uno nuevo.');
          setShowPasswordReset(true);
          setShowNewPasswordForm(false);
        } else {
          setError('Error en el enlace de recuperación: ' + errorDescription.replace(/\+/g, ' '));
          setShowPasswordReset(true);
          setShowNewPasswordForm(false);
        }
        
        // Clean up the URL
        window.history.replaceState(null, '', window.location.pathname);
        setSessionChecked(true);
        return;
      }
      
      // Check current session to see if we have a valid recovery session
      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        console.log('Auth: Session check result', { 
          hasSession: !!session, 
          sessionError: sessionError?.message,
          userEmail: session?.user?.email 
        });
        
        if (sessionError) {
          console.error('Auth: Session error:', sessionError);
          setError('Error al verificar la sesión de recuperación');
          setSessionChecked(true);
          return;
        }
        
        // If we have tokens in URL or reset parameter, and a valid session, show password form
        if ((isReset || type === 'recovery' || accessTokenMatch) && session?.user) {
          console.log('Auth: Valid recovery session detected, showing password form');
          setShowNewPasswordForm(true);
          setShowPasswordReset(false);
          setError('');
          
          // Clean up URL after successful detection
          window.history.replaceState(null, '', window.location.pathname);
        } else if (isReset || type === 'recovery' || accessTokenMatch) {
          // We have recovery indicators but no valid session
          console.log('Auth: Recovery indicators found but no valid session');
          setError('La sesión de recuperación ha expirado o no es válida. Por favor solicita un nuevo enlace.');
          setShowPasswordReset(true);
          setShowNewPasswordForm(false);
          
          // Clean up URL
          window.history.replaceState(null, '', window.location.pathname);
        }
        
      } catch (err) {
        console.error('Auth: Unexpected error checking session:', err);
        setError('Error al verificar la sesión de recuperación');
      } finally {
        setSessionChecked(true);
      }
    };

    // Only run this check once when component mounts
    if (!sessionChecked) {
      checkPasswordResetFlow();
    }
  }, [searchParams, sessionChecked]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !password) {
      setError('Email y contraseña son obligatorios');
      return;
    }

    // Check rate limiting
    const rateLimitCheck = authRateLimit.checkAuth(email);
    if (rateLimitCheck.limited) {
      if (rateLimitCheck.blockUntil) {
        const blockTime = Math.ceil((rateLimitCheck.blockUntil - Date.now()) / 60000);
        setError(`Demasiados intentos fallidos. Intenta nuevamente en ${blockTime} minutos.`);
      } else {
        setError(`Demasiados intentos. Intentos restantes: ${rateLimitCheck.remainingAttempts}`);
      }
      return;
    }

    setLoading(true);
    setError('');

    console.log('Auth: Attempting sign in with email:', email);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        console.error('Sign in error:', error);
        // Record failed attempt
        authRateLimit.recordAuth(email);
        
        if (error.message.includes('Invalid login credentials')) {
          setError('Credenciales incorrectas. Verifica tu email y contraseña.');
        } else if (error.message.includes('Email not confirmed')) {
          setError('Por favor confirma tu email antes de iniciar sesión.');
        } else {
          setError(error.message);
        }
        setLoading(false);
      } else {
        console.log('Sign in successful:', data);
        // Reset rate limiting on successful login
        authRateLimit.resetAuth(email);
        toast.success('¡Bienvenido de vuelta!');
        navigate('/');
      }
    } catch (err) {
      console.error('Unexpected sign in error:', err);
      authRateLimit.recordAuth(email);
      setError('Error inesperado. Intenta nuevamente.');
      setLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!resetEmail) {
      setError('El email es obligatorio para recuperar la contraseña');
      return;
    }

    // Check password reset rate limiting
    const rateLimitCheck = authRateLimit.checkPasswordReset(resetEmail);
    if (rateLimitCheck.limited) {
      if (rateLimitCheck.blockUntil) {
        const blockTime = Math.ceil((rateLimitCheck.blockUntil - Date.now()) / 60000);
        setError(`Demasiados intentos de recuperación. Intenta nuevamente en ${blockTime} minutos.`);
      } else {
        setError(`Demasiados intentos. Intentos restantes: ${rateLimitCheck.remainingAttempts}`);
      }
      return;
    }

    setResetLoading(true);
    setError('');

    console.log('Auth: Attempting password reset for email:', resetEmail);

    try {
      // Use the production URL for redirect
      const redirectUrl = 'https://osbordcampus.vercel.app/auth?type=recovery';
      
      const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
        redirectTo: redirectUrl,
      });

      if (error) {
        console.error('Password reset error:', error);
        authRateLimit.recordPasswordReset(resetEmail);
        
        if (error.message.includes('User not found')) {
          setError('No se encontró una cuenta con ese email. Verifica la dirección.');
        } else if (error.message.includes('Email rate limit exceeded')) {
          setError('Se han enviado demasiados emails de recuperación. Espera unos minutos antes de intentar nuevamente.');
        } else {
          setError('Error al enviar el email de recuperación: ' + error.message);
        }
      } else {
        console.log('Password reset email sent successfully to:', resetEmail);
        toast.success('Email de recuperación enviado. Revisa tu bandeja de entrada y spam.');
        setShowPasswordReset(false);
        setResetEmail('');
        authRateLimit.resetPasswordReset(resetEmail);
      }
    } catch (err) {
      console.error('Unexpected password reset error:', err);
      authRateLimit.recordPasswordReset(resetEmail);
      setError('Error inesperado. Intenta nuevamente.');
    } finally {
      setResetLoading(false);
    }
  };

  const handleNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newPassword || !confirmPassword) {
      setError('Ambos campos de contraseña son obligatorios');
      return;
    }

    if (newPassword.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres');
      return;
    }

    // Enhanced password security checks
    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(newPassword)) {
      setError('La contraseña debe contener al menos una letra minúscula, una mayúscula y un número');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }

    setLoading(true);
    setError('');

    console.log('Auth: Attempting to update password');

    try {
      // Verify we still have a valid session before updating password
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError || !session) {
        console.error('Auth: No valid session for password update:', sessionError);
        setError('La sesión de recuperación ha expirado. Por favor solicita un nuevo enlace de recuperación.');
        setShowPasswordReset(true);
        setShowNewPasswordForm(false);
        return;
      }

      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (error) {
        console.error('Password update error:', error);
        if (error.message.includes('Auth session missing')) {
          setError('Sesión expirada. Por favor solicita un nuevo enlace de recuperación.');
          setShowPasswordReset(true);
          setShowNewPasswordForm(false);
        } else if (error.message.includes('Password should be at least')) {
          setError('La contraseña debe tener al menos 6 caracteres.');
        } else {
          setError('Error al actualizar la contraseña: ' + error.message);
        }
      } else {
        console.log('Password updated successfully');
        toast.success('¡Contraseña actualizada exitosamente! Ahora puedes iniciar sesión con tu nueva contraseña.');
        
        // Clear form and go back to login
        setNewPassword('');
        setConfirmPassword('');
        setShowNewPasswordForm(false);
        setShowPasswordReset(false);
        setError('');
        
        // Redirect to home after successful password change
        setTimeout(() => {
          navigate('/');
        }, 2000);
      }
    } catch (err) {
      console.error('Unexpected password update error:', err);
      setError('Error inesperado al actualizar la contraseña. Intenta nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  const getCardTitle = () => {
    if (showNewPasswordForm) return 'Nueva Contraseña';
    if (showPasswordReset) return 'Recuperar Contraseña';
    return 'Iniciar Sesión';
  };

  const getCardDescription = () => {
    if (showNewPasswordForm) return 'Ingresa tu nueva contraseña para completar el proceso de recuperación';
    if (showPasswordReset) return 'Ingresa tu email para recibir un enlace de recuperación';
    return 'Accede a tu cuenta con tus credenciales';
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-secondary/20 p-3 md:p-4">
      <div className="w-full max-w-sm md:max-w-md">
        <div className="text-center mb-6 md:mb-8">
        <img 
            src="/Instituto_Osbord.png" 
            alt="Instituto Osbord Logo" 
            className="h-30 w-30 max-h-36 max-w-36 mx-auto mb-3 md:mb-4 object-contain" 
 
            />
            <h1 className="text-xl md:text-2xl font-bold text-foreground">
              Bienvenido a Instituto Osbord
            </h1>
          <p className="text-sm md:text-base text-muted-foreground">
            Tu plataforma de aprendizaje en línea
          </p>
        </div>

        <Card>
          <CardHeader className="pb-4 md:pb-6">
            <CardTitle className="text-lg md:text-xl">{getCardTitle()}</CardTitle>
            <CardDescription className="text-sm md:text-base">{getCardDescription()}</CardDescription>
          </CardHeader>
          <CardContent>
            {showNewPasswordForm ? (
              <form onSubmit={handleNewPassword} className="space-y-3 md:space-y-4">
                {error && (
                  <Alert variant="destructive">
                    <AlertDescription className="text-sm">{error}</AlertDescription>
                  </Alert>
                )}

                <Alert>
                  <AlertDescription className="text-sm">
                    ✅ Enlace de recuperación válido. Puedes establecer tu nueva contraseña ahora.
                  </AlertDescription>
                </Alert>

                <div className="space-y-2">
                  <Label htmlFor="new-password" className="text-sm">Nueva Contraseña</Label>
                  <Input
                    id="new-password"
                    type="password"
                    placeholder="Ingresa tu nueva contraseña"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                     required
                     minLength={8}
                     className="h-10 md:h-11"
                  />
                  <p className="text-xs text-muted-foreground">
                    Debe tener al menos 8 caracteres, incluyendo mayúsculas, minúsculas y números
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm-password" className="text-sm">Confirmar Contraseña</Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    placeholder="Confirma tu nueva contraseña"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                     required
                     minLength={8}
                     className="h-10 md:h-11"
                  />
                </div>

                <div className="space-y-2">
                  <Button type="submit" className="w-full h-10 md:h-11 text-sm md:text-base" disabled={loading}>
                    {loading ? 'Actualizando...' : 'Actualizar Contraseña'}
                  </Button>
                  
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full h-10 md:h-11 text-sm md:text-base"
                    onClick={() => {
                      setShowNewPasswordForm(false);
                      setNewPassword('');
                      setConfirmPassword('');
                      setError('');
                      navigate('/auth', { replace: true });
                    }}
                  >
                    Cancelar
                  </Button>
                </div>
              </form>
            ) : !showPasswordReset ? (
              <form onSubmit={handleSignIn} className="space-y-3 md:space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="login-email" className="text-sm">Email</Label>
                  <Input
                    id="login-email"
                    type="email"
                    placeholder="tu@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    className="h-10 md:h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="login-password" className="text-sm">Contraseña</Label>
                  <Input
                    id="login-password"
                    type="password"
                    placeholder="Tu contraseña"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    className="h-10 md:h-11"
                  />
                </div>
                
                <div className="text-right">
                  <button
                    type="button"
                    onClick={() => {
                      setShowPasswordReset(true);
                      setError('');
                    }}
                    className="text-xs md:text-sm text-primary hover:underline"
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>

                {error && (
                  <Alert variant="destructive">
                    <AlertDescription className="text-sm">{error}</AlertDescription>
                  </Alert>
                )}
                
                <Button type="submit" className="w-full h-10 md:h-11 text-sm md:text-base" disabled={loading}>
                  {loading ? 'Iniciando sesión...' : 'Iniciar Sesión'}
                </Button>
              </form>
            ) : (
              <form onSubmit={handlePasswordReset} className="space-y-3 md:space-y-4">
                <Alert>
                   <AlertDescription className="text-sm space-y-2">
                        <p>Te enviaremos un enlace de acceso a tu correo electrónico.</p>
                        <p>Haz clic en él para ingresar directamente a tu cuenta.</p>
                        <p>Una vez dentro, podrás establecer una nueva contraseña desde la sección de configuración.</p>
                  </AlertDescription>
                </Alert>

                <div className="space-y-2">
                  <Label htmlFor="reset-email" className="text-sm">Email</Label>
                  <Input
                    id="reset-email"
                    type="email"
                    placeholder="tu@email.com"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    required
                    autoComplete="email"
                    className="h-10 md:h-11"
                  />
                </div>

                {error && (
                  <Alert variant="destructive">
                    <AlertDescription className="text-sm">{error}</AlertDescription>
                  </Alert>
                )}

                <div className="space-y-2">
                  <Button type="submit" className="w-full h-10 md:h-11 text-sm md:text-base" disabled={resetLoading}>
                    {resetLoading ? 'Enviando...' : 'Enviar Email de Recuperación'}
                  </Button>
                  
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full h-10 md:h-11 text-sm md:text-base"
                    onClick={() => {
                      setShowPasswordReset(false);
                      setResetEmail('');
                      setError('');
                    }}
                  >
                    Volver al Inicio de Sesión
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>

        <div className="text-center mt-4 md:mt-6 text-xs md:text-sm text-muted-foreground space-y-1 md:space-y-2">
          <p>
            ¿No tienes cuenta? Contacta al administrador para obtener acceso.
          </p>
          <p>
            Al continuar, aceptas nuestros términos de servicio y política de privacidad.
          </p>
          <a 
            href="https://osbord.vercel.app/" 
            target="_blank" 
            rel="noopener noreferrer"
            className="inline-block mt-2 text-primary hover:underline transition-colors"
          >
            ← Volver a Osbord
          </a>
        </div>
      </div>
    </div>
  );
}
