interface OsbordLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  hideText?: boolean;   // nueva prop opcional para ocultar el texto
}

export const OsbordLogo = ({ className = "", size = 'md', hideText = false }: OsbordLogoProps) => {
  const sizeClasses = {
     sm: 'h-10 w-10',  // 40px
     md: 'h-16 w-16',  // 64px
     lg: 'h-28 w-28'   // 96px
  };

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <img 
        src="/Instituto_Osbord.png" 
        alt="Instituto Osbord Logo" 
        className={`${sizeClasses[size]} object-contain`}
      />
      {!hideText && (
        <span className="font-bold text-lg text-black">Instituto Osbord</span>
      )}
    </div>
  );
};
