
import { CreateUserDialog } from "./dialogs/CreateUserDialog";
import { EditUserDialog } from "./dialogs/EditUserDialog";
import { AssignCourseDialog } from "./dialogs/AssignCourseDialog";
import { UnassignCourseDialog } from "./dialogs/UnassignCourseDialog";
import { UserRole, User, Course } from "@/contexts/types";

// Use Supabase types directly
interface SupabaseUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'instructor' | 'student';
  avatar?: string;
  created_at: string;
  updated_at: string;
}

interface SupabaseCourse {
  id: string;
  title: string;
  description?: string;
  instructor_id: string;
  published: boolean;
  created_at: string;
  updated_at: string;
}

interface UserDialogsProps {
  // Create dialog
  isCreateDialogOpen: boolean;
  setIsCreateDialogOpen: (open: boolean) => void;
  newUser: { name: string; email: string; role: UserRole; enrolledCourses: string[] };
  setNewUser: (user: any) => void;
  onCreateUser: () => void;

  // Edit dialog
  isEditDialogOpen: boolean;
  setIsEditDialogOpen: (open: boolean) => void;
  editingUser: SupabaseUser | null;
  setEditingUser: (user: SupabaseUser | null) => void;
  onEditUser: (updates: any) => void;

  // Assign course dialog
  isAssignCourseDialogOpen: boolean;
  setIsAssignCourseDialogOpen: (open: boolean) => void;
  assigningUser: SupabaseUser | null;
  selectedCourse: string;
  setSelectedCourse: (courseId: string) => void;
  courseDuration: string;
  setCourseDuration: (duration: string) => void;
  courseDurationUnit: string;
  setCourseDurationUnit: (unit: string) => void;
  availableCourses: SupabaseCourse[];
  onAssignCourse: () => void;

  // Unassign course dialog
  isUnassignCourseDialogOpen: boolean;
  setIsUnassignCourseDialogOpen: (open: boolean) => void;
  unassigningUser: SupabaseUser | null;
  selectedUnassignCourse: string;
  setSelectedUnassignCourse: (courseId: string) => void;
  getUserEnrolledCourses: (user: SupabaseUser) => SupabaseCourse[];
  onUnassignCourse: () => void;
}

// Helper function to convert SupabaseUser to User
const convertSupabaseUserToUser = (supabaseUser: SupabaseUser): User => ({
  id: supabaseUser.id,
  name: supabaseUser.name,
  email: supabaseUser.email,
  role: supabaseUser.role as UserRole,
  avatar: supabaseUser.avatar,
  enrolledCourses: [],
  createdAt: new Date(supabaseUser.created_at)
});

// Helper function to convert SupabaseCourse to Course
const convertSupabaseCourseToCore = (supabaseCourse: SupabaseCourse): Course => ({
  id: supabaseCourse.id,
  title: supabaseCourse.title,
  description: supabaseCourse.description || '',
  instructor: supabaseCourse.instructor_id,
  instructorName: '',
  duration: '',
  category: '',
  students: [],
  modules: [],
  createdAt: new Date(supabaseCourse.created_at),
  published: supabaseCourse.published,
  passingGrade: 70
});

export const UserDialogs = (props: UserDialogsProps) => {
  return (
    <>
      <CreateUserDialog
        isOpen={props.isCreateDialogOpen}
        setIsOpen={props.setIsCreateDialogOpen}
        newUser={props.newUser}
        setNewUser={props.setNewUser}
        onCreateUser={props.onCreateUser}
      />

      <EditUserDialog
        isOpen={props.isEditDialogOpen}
        setIsOpen={props.setIsEditDialogOpen}
        editingUser={props.editingUser ? convertSupabaseUserToUser(props.editingUser) : null}
        setEditingUser={(user: User | null) => {
          if (user) {
            // Convert back to SupabaseUser format
            const supabaseUser: SupabaseUser = {
              id: user.id,
              name: user.name,
              email: user.email,
              role: user.role,
              avatar: user.avatar,
              created_at: user.createdAt.toISOString(),
              updated_at: user.createdAt.toISOString()
            };
            props.setEditingUser(supabaseUser);
          } else {
            props.setEditingUser(null);
          }
        }}
        onEditUser={props.onEditUser}
      />

      <AssignCourseDialog
        isOpen={props.isAssignCourseDialogOpen}
        setIsOpen={props.setIsAssignCourseDialogOpen}
        assigningUser={props.assigningUser ? convertSupabaseUserToUser(props.assigningUser) : null}
        selectedCourse={props.selectedCourse}
        setSelectedCourse={props.setSelectedCourse}
        courseDuration={props.courseDuration}
        setCourseDuration={props.setCourseDuration}
        courseDurationUnit={props.courseDurationUnit}
        setCourseDurationUnit={props.setCourseDurationUnit}
        availableCourses={props.availableCourses.map(convertSupabaseCourseToCore)}
        onAssignCourse={props.onAssignCourse}
        userAssignments={[]} // We'll get this from context if needed
      />

      <UnassignCourseDialog
        isOpen={props.isUnassignCourseDialogOpen}
        setIsOpen={props.setIsUnassignCourseDialogOpen}
        unassigningUser={props.unassigningUser ? convertSupabaseUserToUser(props.unassigningUser) : null}
        selectedUnassignCourse={props.selectedUnassignCourse}
        setSelectedUnassignCourse={props.setSelectedUnassignCourse}
        getUserEnrolledCourses={(user: User) => {
          // Convert User back to SupabaseUser to call the original function
          const supabaseUser: SupabaseUser = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            avatar: user.avatar,
            created_at: user.createdAt.toISOString(),
            updated_at: user.createdAt.toISOString()
          };
          return props.getUserEnrolledCourses(supabaseUser).map(convertSupabaseCourseToCore);
        }}
        onUnassignCourse={props.onUnassignCourse}
      />
    </>
  );
};
