import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type UserRole = 'Admin' | 'Manager' | 'Employee';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string;
  workspaceId?: string; // Supabase workspace UUID
  createdAt: string;
  status: 'active' | 'invited';
}

export interface Project {
  id: string;
  name: string;
  description: string;
  members: string[]; // User IDs
  status: 'Active' | 'On Hold' | 'Completed';
  color?: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  projectId: string;
  status: 'Todo' | 'In Progress' | 'Done';
  priority: 'Low' | 'Medium' | 'High';
  assigneeIds: string[];   // multiple assignees via task_assignees junction
  assigneeId: string;      // kept for backward compat (primary assignee)
  dueDate: string;
  createdAt: string;
}

export interface Comment {
  id: string;
  taskId: string;
  userId: string;
  content: string;
  createdAt: string;
}

export interface Attachment {
  id: string;
  taskId: string;
  uploadedBy: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  storagePath: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: string;
  taskId?: string;
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

interface AppState {
  currentUser: UserProfile | null;
  users: UserProfile[];
  projects: Project[];
  tasks: Task[];
  comments: Comment[];
  attachments: Attachment[];
  notifications: Notification[];
  isSidebarCollapsed: boolean;
  isAuthChecking: boolean;
  _hasHydrated: boolean;

  // Actions
  setHasHydrated: (state: boolean) => void;
  setCurrentUser: (user: UserProfile | null) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setAuthChecking: (isChecking: boolean) => void;

  // Project Actions
  addProject: (project: Project) => void;
  updateProject: (project: Project) => void;
  deleteProject: (id: string) => void;

  // Task Actions
  addTask: (task: Task) => void;
  updateTask: (task: Task) => void;
  deleteTask: (id: string) => void;
  moveTask: (taskId: string, newStatus: Task['status']) => void;
  updateTaskStatus: (taskId: string, newStatus: Task['status']) => void;

  // Comment Actions
  addComment: (comment: Comment) => void;
  removeComment: (id: string) => void;

  // Attachment Actions
  addAttachment: (attachment: Attachment) => void;
  removeAttachment: (id: string) => void;

  // Bulk Setters (for Supabase sync)
  setUsers: (users: UserProfile[]) => void;
  setProjects: (projects: Project[]) => void;
  setTasks: (tasks: Task[]) => void;
  setComments: (comments: Comment[]) => void;
  setAttachments: (attachments: Attachment[]) => void;
  setNotifications: (notifications: Notification[]) => void;
  addNotification: (notification: Notification) => void;
  markNotificationAsRead: (id: string) => void;
  updateUser: (id: string, updates: Partial<UserProfile>) => void;
}

// Initial Mock Data
export const initialUsers: UserProfile[] = [
  { id: '11111111-1111-4111-a111-111111111111', name: 'Aadarsh Mishra', email: 'aadarsh@company.com', role: 'Admin', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=1', workspaceId: 'cfd63d51-e17a-4b70-8c02-157fae18d386', createdAt: new Date().toISOString(), status: 'active' },
  { id: '22222222-2222-4222-a222-222222222222', name: 'Dimple', email: 'dimple@company.com', role: 'Manager', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=2', createdAt: new Date().toISOString(), status: 'active' },
  { id: '6d994a7b-0d03-46b8-babc-bcec622c3de3', name: 'Nitya Sanjeev Pandey', email: 'nityasanjeevpandey@gmail.com', role: 'Employee', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=3', createdAt: new Date().toISOString(), status: 'active' },
];

const initialProjects: Project[] = [
  { id: 'p1', name: 'AI Website Redesign', description: 'Redesigning the main AI platform website for better UX.', members: ['11111111-1111-4111-a111-111111111111', '22222222-2222-4222-a222-222222222222', '6d994a7b-0d03-46b8-babc-bcec622c3de3'], status: 'Active', color: 'bg-primary' },
  { id: 'p2', name: 'Personal Projects', description: 'Internal tools and personal experiments for the team.', members: ['11111111-1111-4111-a111-111111111111'], status: 'Active', color: 'bg-amber-500' },
  { id: 'p3', name: 'Team Projects', description: 'Collaborative projects for the entire workspace.', members: ['11111111-1111-4111-a111-111111111111', '22222222-2222-4222-a222-222222222222', '6d994a7b-0d03-46b8-babc-bcec622c3de3'], status: 'Active', color: 'bg-emerald-500' },
  { id: 'p4', name: 'Illustration', description: 'Custom illustrations for marketing and product use.', members: ['22222222-2222-4222-a222-222222222222'], status: 'Active', color: 'bg-purple-500' },
];

const initialTasks: Task[] = [
  { id: 't1', title: 'Motion Studio', description: 'Create motion graphics for the landing page.', projectId: 'p1', status: 'Todo', priority: 'High', dueDate: '10 Dec 2024', assigneeId: '11111111-1111-4111-a111-111111111111', assigneeIds: ['11111111-1111-4111-a111-111111111111'], createdAt: '2024-11-01' },
  { id: 't2', title: 'Learning App Redesign', description: 'Update the UI for the mobile learning application.', projectId: 'p2', status: 'In Progress', priority: 'Medium', dueDate: '3 Dec 2024', assigneeId: '6d994a7b-0d03-46b8-babc-bcec622c3de3', assigneeIds: ['6d994a7b-0d03-46b8-babc-bcec622c3de3'], createdAt: '2024-11-05' },
  { id: 't3', title: 'Design Hive', description: 'Collaborate on the new design system components.', projectId: 'p3', status: 'Todo', priority: 'Low', dueDate: '2 Jan 2025', assigneeId: '11111111-1111-4111-a111-111111111111', assigneeIds: ['11111111-1111-4111-a111-111111111111'], createdAt: '2024-11-10' },
  { id: 't4', title: 'Bella App Design', description: 'Finalize the checkout flow for Bella App.', projectId: 'p1', status: 'Done', priority: 'High', dueDate: '22 Nov 2024', assigneeId: '22222222-2222-4222-a222-222222222222', assigneeIds: ['22222222-2222-4222-a222-222222222222'], createdAt: '2024-10-20' },
];

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      users: [],
      projects: [],
      tasks: [],
      comments: [],
      attachments: [],
      notifications: [],
      currentUser: null,
      isSidebarCollapsed: false,
      isAuthChecking: true,
      _hasHydrated: false,

      setHasHydrated: (state) => set({ _hasHydrated: state }),
      setCurrentUser: (user) => set({ currentUser: user }),
      toggleSidebar: () => set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),
      setSidebarCollapsed: (collapsed) => set({ isSidebarCollapsed: collapsed }),
      setAuthChecking: (isAuthChecking) => set({ isAuthChecking }),

      addProject: (project) => set((state) => ({ projects: [...state.projects, project] })),
      updateProject: (project) => set((state) => ({
        projects: state.projects.map((p) => (p.id === project.id ? project : p)),
      })),
      deleteProject: (id) => set((state) => ({
        projects: state.projects.filter((p) => p.id !== id),
      })),

      addTask: (task) => set((state) => ({ tasks: [...state.tasks, task] })),
      updateTask: (task) => set((state) => ({
        tasks: state.tasks.map((t) => (t.id === task.id ? task : t)),
      })),
      deleteTask: (id) => set((state) => ({
        tasks: state.tasks.filter((t) => t.id !== id),
      })),
      moveTask: (taskId, newStatus) => set((state) => ({
        tasks: state.tasks.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)),
      })),
      updateTaskStatus: (taskId, newStatus) => set((state) => ({
        tasks: state.tasks.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)),
      })),

      addComment: (comment) => set((state) => ({
        comments: state.comments.some(c => c.id === comment.id)
          ? state.comments // deduplicate — don't add if already exists
          : [...state.comments, comment],
      })),
      removeComment: (id) => set((state) => ({
        comments: state.comments.filter(c => c.id !== id),
      })),

      addAttachment: (attachment) => set((state) => ({
        attachments: state.attachments.some(a => a.id === attachment.id)
          ? state.attachments
          : [...state.attachments, attachment],
      })),
      removeAttachment: (id) => set((state) => ({
        attachments: state.attachments.filter(a => a.id !== id),
      })),

      // Bulk Setters
      setUsers: (users) => set({ users }),
      setProjects: (projects) => set({ projects }),
      setTasks: (tasks) => set({ tasks }),
      setComments: (comments) => set({ comments }),
      setAttachments: (attachments) => set({ attachments }),
      setNotifications: (notifications) => set({ notifications }),
      addNotification: (notification) => set((state) => ({
        notifications: state.notifications.some(n => n.id === notification.id)
          ? state.notifications
          : [notification, ...state.notifications],
      })),
      markNotificationAsRead: (id: string) => set((state) => ({
        notifications: state.notifications.map(n => n.id === id ? { ...n, isRead: true } : n),
      })),
      updateUser: (id, updates) => set((state) => {
        const updatedUsers = state.users.map(u => u.id === id ? { ...u, ...updates } : u);
        const isSelf = state.currentUser?.id === id;
        return {
          users: updatedUsers,
          currentUser: isSelf ? { ...state.currentUser!, ...updates } : state.currentUser
        };
      }),
    }),
    {
      name: 'garunacdx-storage-v7', // v7: multi-assignee support
      onRehydrateStorage: (state) => {
        return () => state.setHasHydrated(true);
      },
    }
  )
);

