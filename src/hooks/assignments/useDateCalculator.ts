
export const useDateCalculator = () => {
  const calculateExpirationDate = (duration: number, unit: string): Date => {
    const now = new Date();
    let expiresAt: Date;

    switch (unit) {
      case 'minutes':
        expiresAt = new Date(now.getTime() + duration * 60 * 1000);
        break;
      case 'days':
        expiresAt = new Date(now.getTime() + duration * 24 * 60 * 60 * 1000);
        break;
      case 'months':
        expiresAt = new Date(now.getFullYear(), now.getMonth() + duration, now.getDate(), now.getHours(), now.getMinutes(), now.getSeconds());
        break;
      default:
        expiresAt = new Date(now.getTime() + duration * 24 * 60 * 60 * 1000);
    }

    return expiresAt;
  };

  return { calculateExpirationDate };
};
