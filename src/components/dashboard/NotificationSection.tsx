
import { useLMS } from "@/contexts/LMSContext";
import { NotificationPanel } from "@/components/NotificationPanel";

export const NotificationSection = () => {
  const { currentUser } = useLMS();

  if (!currentUser || currentUser.role === 'student') {
    return null;
  }

  return (
    <div className="grid grid-cols-1 gap-6">
      <NotificationPanel />
    </div>
  );
};
