
import { LMSLayout } from "@/components/LMSLayout";
import UserManagementPage from "@/components/users/UserManagementPage";

const Users = () => {
  return (
    <LMSLayout title="Gestión de Usuarios">
      <UserManagementPage />
    </LMSLayout>
  );
};

export default Users;
