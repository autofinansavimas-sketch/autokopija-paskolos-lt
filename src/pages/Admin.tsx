import { CarWishes, CarMatchesBell } from "@/components/CarWishes";
import { NewSubmissionNotifier } from "@/components/AdminNotifications";
import { useState, useEffect, useMemo, useRef } from "react";
import { z } from "zod";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { syncToMeta } from "@/lib/syncToMeta";
import { createClientHandoff, type HandoffRecipient } from "@/lib/clientHandoff";
import { approvedCompletionPatch, completionNeedsApproval } from "@/lib/completionApproval";
import { CompletionAmountDialog } from "@/components/CompletionAmountDialog";
import { SEOHead } from "@/components/SEOHead";
import { 
  LogOut, 
  RefreshCw, 
  MessageSquare, 
  Phone, 
  Mail, 
  Euro, 
  Calendar,
  User,
  Loader2,
  Send,
  Trash2,
  Car,
  Plus,
  X,
  GripVertical,
  Users,
  Copy,
  Share2,
  LayoutDashboard,
  Search,
  Clock,
  RotateCcw,
  Archive,
  MessageCircle,
  Pencil,
  Check,
  Check as CheckIcon,
  Palette,
  ChevronLeft,
  ChevronRight,
  Download,
  Flame,
  AlertTriangle,
  Sparkles,
  Eye,
  EyeOff,
  Moon,
  PanelTopClose,
  PanelTopOpen,
  Facebook,
} from "lucide-react";
import * as XLSX from "xlsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import UserManagement from "@/components/UserManagement";
import ClientTools from "@/components/ClientTools";

import CallCalendar from "@/components/CallCalendar";
import AddReminderDialog from "@/components/AddReminderDialog";
import TodayReminders from "@/components/TodayReminders";
import AdminStats from "@/components/AdminStats";
import AdminCharts from "@/components/AdminCharts";
import QuickFilters from "@/components/QuickFilters";
import { MetaHealthPanel } from "@/components/MetaHealthPanel";
import { MetaConnectPanel } from "@/components/MetaConnectPanel";
import AdminAIChat from "@/components/AdminAIChat";
import CommandPalette from "@/components/CommandPalette";
import AdminAutomations from "@/components/AdminAutomations";
import { Bell, BarChart3, Zap, CheckSquare } from "lucide-react";
import { TodoList } from "@/components/TodoList";

import { OperatorPicker, OperatorBadge } from "@/components/OperatorPicker";
import { useOperator, tagCommentWithOperator, parseOperatorTag } from "@/hooks/use-operator";
import QuickAddClient from "@/components/QuickAddClient";
import { useOperatorHeartbeat } from "@/hooks/use-operator-heartbeat";
import OperatorTimeStats from "@/components/OperatorTimeStats";
import MyDaySummary from "@/components/MyDaySummary";
import OperatorStats from "@/components/OperatorStats";
import { useIsMobile } from "@/hooks/use-mobile";
import AdminClientList from "@/components/AdminClientList";
import { clientWorkState } from "@/lib/clientWorkQueue";

const CARD_TAGS: { value: string; cls: string }[] = [
  { value: "Karštas", cls: "bg-red-100 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-300" },
  { value: "Laukia banko", cls: "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950 dark:text-amber-300" },
  { value: "VIP", cls: "bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-950 dark:text-violet-300" },
  { value: "Laukia dokumentų", cls: "bg-sky-100 text-sky-700 border-sky-200 dark:bg-sky-950 dark:text-sky-300" },
];
const tagCls = (t: string) => CARD_TAGS.find((x) => x.value === t)?.cls ?? "bg-muted text-foreground";

interface Submission {
  id: string;
  assigned_to?: string | null;
  tags?: string[] | null;
  next_action?: string | null;
  name: string | null;
  email: string;
  phone: string;
  amount: string | null;
  loan_type: string | null;
  loan_period: string | null;
  status: string;
  source?: string | null;
  page_id?: string | null;
  brand?: string | null;
  fb_lead_id?: string | null;
  fb_form_name?: string | null;
  fb_campaign_name?: string | null;
  fb_ad_name?: string | null;
  fb_platform?: string | null;

  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

interface Comment {
  id: string;
  submission_id: string;
  comment: string;
  created_at: string;
  user_id: string | null;
  user_email?: string;
  user_display_name?: string;
}

interface CallReminder {
  id: string;
  submission_id: string | null;
  call_date: string;
  call_time: string;
  notes: string | null;
  completed: boolean;
  assigned_operator?: string | null;
}

const FOLLOW_UP_MESSAGE = `Sveiki,

Gavome jūsų užklausą ir nekantraujame jums padėti.

Bandėme su jumis susisiekti, tačiau nesėkmingai.

Labai lauksime jūsų skambučio arba žinutės kada galime jums paskambinti.

"AUTOPASKOLOS.LT" komanda`;

const STATUS_CONFIG_STORAGE_KEY = "admin_status_config";
const STATUS_CONFIG_ROW_ID = "global";
const SUBMISSION_SELECT = "id,name,email,phone,amount,loan_type,loan_period,status,source,page_id,brand,fb_lead_id,fb_form_name,fb_campaign_name,fb_ad_name,fb_platform,assigned_to,tags,next_action,created_at,updated_at,deleted_at";
const LEGACY_SUBMISSION_SELECT = "id,name,email,phone,amount,loan_type,loan_period,status,source,created_at,updated_at";
// Nuo šios datos nauji Facebook lead'ai keliauja ir į bendras paraiškas
const FB_SHARED_FROM = new Date("2026-09-11T00:00:00Z").getTime();

const DEFAULT_STATUS_CONFIG = [
  { value: "new", label: "Nauji", color: "bg-blue-500", borderColor: "border-blue-500" },
  { value: "contacted", label: "Susisiekta", color: "bg-yellow-500", borderColor: "border-yellow-500" },
  { value: "completed", label: "Užbaigti", color: "bg-green-500", borderColor: "border-green-500" },
  { value: "not_financed", label: "Nefinansuojami", color: "bg-orange-500", borderColor: "border-orange-500" },
  { value: "ateityje", label: "Ateityje", color: "bg-purple-500", borderColor: "border-purple-500" },
  { value: "cancelled", label: "Atšaukti", color: "bg-red-500", borderColor: "border-red-500" },
  { value: "outsource_", label: "Outsource", color: "bg-teal-500", borderColor: "border-teal-500" },
  { value: "outsource_susisiekta", label: "Outsource susisiekta", color: "bg-cyan-500", borderColor: "border-cyan-500" },
  { value: "outsource_nekelia", label: "Outsource nekelia", color: "bg-pink-500", borderColor: "border-pink-500" },
  { value: "nekelia", label: "Nekelia", color: "bg-pink-500", borderColor: "border-pink-500" },
  { value: "nekelia_ragelio", label: "Nekelia ragelio", color: "bg-pink-500", borderColor: "border-pink-500" },
  { value: "nusiusta_paraiska_", label: "Nusiųsta paraiška", color: "bg-indigo-500", borderColor: "border-indigo-500" },
  { value: "out_neaktualu", label: "Out neaktualu", color: "bg-orange-500", borderColor: "border-orange-500" },
  { value: "outsource_completed", label: "Outsource užbaigti", color: "bg-green-500", borderColor: "border-green-500" },
];

const INACTIVE_STATUSES = new Set(['completed','cancelled','not_financed','out_neaktualu','nekelia','nekelia_ragelio','outsource_nekelia','outsource_completed','ateityje']);

const AVAILABLE_COLORS = [
  { color: "bg-blue-500", borderColor: "border-blue-500" },
  { color: "bg-yellow-500", borderColor: "border-yellow-500" },
  { color: "bg-green-500", borderColor: "border-green-500" },
  { color: "bg-orange-500", borderColor: "border-orange-500" },
  { color: "bg-red-500", borderColor: "border-red-500" },
  { color: "bg-purple-500", borderColor: "border-purple-500" },
  { color: "bg-pink-500", borderColor: "border-pink-500" },
  { color: "bg-teal-500", borderColor: "border-teal-500" },
  { color: "bg-indigo-500", borderColor: "border-indigo-500" },
  { color: "bg-cyan-500", borderColor: "border-cyan-500" },
];

const normalizeSearchText = (value: string | null | undefined) =>
  (value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const chunkArray = <T,>(items: T[], size: number) => {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
};

const formatStatusLabel = (value: string) =>
  value
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ") || "Be statuso";

interface StatusConfig {
  value: string;
  label: string;
  color: string;
  borderColor: string;
}

const isStatusConfigItem = (value: unknown): value is StatusConfig => {
  const item = value as Partial<StatusConfig>;
  return Boolean(
    item &&
    typeof item.value === "string" &&
    typeof item.label === "string" &&
    typeof item.color === "string" &&
    typeof item.borderColor === "string"
  );
};

const normalizeStatusConfig = (value: unknown): StatusConfig[] =>
  Array.isArray(value) ? value.filter(isStatusConfigItem) : [];

const mergeStatusConfigs = (...configs: StatusConfig[][]) => {
  const merged: StatusConfig[] = [];
  configs.flat().forEach((item) => {
    if (!merged.some((existing) => existing.value === item.value)) {
      merged.push(item);
    }
  });
  return merged;
};

const readStatusConfigFromLocalStorage = () => {
  const saved = localStorage.getItem(STATUS_CONFIG_STORAGE_KEY);
  if (!saved) return DEFAULT_STATUS_CONFIG;

  try {
    const parsed = normalizeStatusConfig(JSON.parse(saved));
    // Trust saved config as-is so deleted columns stay deleted.
    return parsed.length > 0 ? parsed : DEFAULT_STATUS_CONFIG;
  } catch {
    localStorage.removeItem(STATUS_CONFIG_STORAGE_KEY);
    return DEFAULT_STATUS_CONFIG;
  }
};

// Make.com webhook: siunčiamas, kai paraiška perkeliama į „Užbaigti"
const MAKE_COMPLETED_WEBHOOK_URL = "https://hook.eu2.make.com/qwd6jpks0sfups35574yg9hpo0t7r5wu";

const sendCompletedToMake = (lead: Submission | undefined, submissionId: string) => {
  const budget = lead?.amount ?? null;
  const payload = {
    email: lead?.email ?? null,
    budget,
    value: budget,
    name: lead?.name ?? null,
    phone: lead?.phone ?? null,
    status: "completed",
    submission_id: submissionId,
    completed_at: new Date().toISOString(),
  };

  fetch(MAKE_COMPLETED_WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
    .then(res => {
      if (!res.ok) console.error("Make webhook responded with status", res.status);
    })
    .catch(err => console.error("Make webhook failed:", err));
};

export default function Admin() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [deletedSubmissions, setDeletedSubmissions] = useState<Submission[]>([]);
  const [comments, setComments] = useState<Record<string, Comment[]>>({});
  const [newComments, setNewComments] = useState<Record<string, string>>({});
  const [reminders, setReminders] = useState<CallReminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [submittingComment, setSubmittingComment] = useState<string | null>(null);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [addingSubmission, setAddingSubmission] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const selectedSubmissionRef = useRef(selectedSubmission);
  selectedSubmissionRef.current = selectedSubmission;
  const [editingAmount, setEditingAmount] = useState(false);
  const [sendingEmail, setSendingEmail] = useState<string | null>(null);
  const [emailBrand, setEmailBrand] = useState("autopaskolos");
  const [amountDraft, setAmountDraft] = useState("");
  const [savingAmount, setSavingAmount] = useState(false);
  const [completionQueue, setCompletionQueue] = useState<Submission[]>([]);
  const [approvingCompletion, setApprovingCompletion] = useState(false);
  const completionSavingRef = useRef(false);
  const [handingOff, setHandingOff] = useState(false);
  const [draggedSubmission, setDraggedSubmission] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);
  const [statusConfig, setStatusConfig] = useState<StatusConfig[]>(readStatusConfigFromLocalStorage);
  const [statusConfigLoaded, setStatusConfigLoaded] = useState(false);
  const [addColumnDialogOpen, setAddColumnDialogOpen] = useState(false);
  const [newColumnName, setNewColumnName] = useState("");
  const [newColumnColor, setNewColumnColor] = useState(AVAILABLE_COLORS[0]);
  const [editingColumn, setEditingColumn] = useState<string | null>(null);
  const [editingColumnLabel, setEditingColumnLabel] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [profiles, setProfiles] = useState<{ user_id: string; email: string; display_name?: string | null }[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [reminderDialogOpen, setReminderDialogOpen] = useState(false);
  const [showCharts, setShowCharts] = useState(false);
  const [quickFilter, setQuickFilter] = useState<string | null>(null);
  const [latestLimit, setLatestLimit] = useState<number>(10);
  const [sheetTab, setSheetTab] = useState<string>("info");
  const [stalePulseEnabled, setStalePulseEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem("admin_stale_pulse_enabled") !== "false";
    } catch {
      return true;
    }
  });
  const [snoozeMap, setSnoozeMap] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem("admin_stale_snoozes");
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const snoozeSubmission = (id: string) => {
    const until = Date.now() + 24 * 60 * 60 * 1000;
    const next = { ...snoozeMap, [id]: until };
    setSnoozeMap(next);
    try {
      localStorage.setItem("admin_stale_snoozes", JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    toast({ title: "Snaudžiama 24 val.", description: "Perspėjimas šiai kortelei išjungtas 24 val." });
  };
  const [activeTab, setActiveTab] = useState<string>("kanban");
  const [leadSearch, setLeadSearch] = useState("");
  const [leadSourceFilter, setLeadSourceFilter] = useState<string>("all");
  const [leadCampaignFilter, setLeadCampaignFilter] = useState<string>("all");

  const [leadStatusFilter, setLeadStatusFilter] = useState<string>("all");
  const [leadSort, setLeadSort] = useState<"new" | "old" | "amount" | "name">("new");
  const [fbBulkStatus, setFbBulkStatus] = useState<string>("");
  const [fbBrandTab, setFbBrandTab] = useState<string>("all");
  const [fbSelected, setFbSelected] = useState<string[]>([]);
  const [fbExpanded, setFbExpanded] = useState<string[]>([]);
  const [fbVisibleCount, setFbVisibleCount] = useState(20);
  const [fbColumnLimits, setFbColumnLimits] = useState<Record<string, number>>({});
  const [fbView, setFbView] = useState<"cards" | "list">(() => {
    try {
      return (localStorage.getItem("admin_fb_view") as "cards" | "list") || "cards";
    } catch {
      return "cards";
    }
  });
  const setFbViewPersisted = (v: "cards" | "list") => {
    setFbView(v);
    try { localStorage.setItem("admin_fb_view", v); } catch { /* ignore */ }
  };

  const [fbBulkDeleting, setFbBulkDeleting] = useState(false);
  const [myDayOnly, setMyDayOnly] = useState(false);
  const [assignedFilter, setAssignedFilter] = useState<string>("all");
  const [tagFilter, setTagFilter] = useState<string>("all");
  const [showExtraFilters, setShowExtraFilters] = useState(false);
  const [showBoard, setShowBoard] = useState(false);
  const [nextActionDraft, setNextActionDraft] = useState<string>("");
  const isMobile = useIsMobile();
  const MOBILE_PAGE_SIZE = 8;
  const [expandedLists, setExpandedLists] = useState<Record<string, boolean>>({});
  const [collapsedColumns, setCollapsedColumns] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem("admin_collapsed_columns") || "{}");
    } catch {
      return {};
    }
  });
  const toggleColumnCollapse = (value: string) => {
    setCollapsedColumns((prev) => {
      const next = { ...prev, [value]: !prev[value] };
      try {
        localStorage.setItem("admin_collapsed_columns", JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };
  const jumpToColumn = (value: string) => {
    setCollapsedColumns((prev) => {
      const next = { ...prev, [value]: false };
      try {
        localStorage.setItem("admin_collapsed_columns", JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
    requestAnimationFrame(() => {
      document.getElementById(`kanban-col-${value}`)?.scrollIntoView({ behavior: "smooth", inline: "start", block: "nearest" });
    });
  };
  const areAllColumnsCollapsed = () => statusConfig.every((c) => collapsedColumns[c.value]);
  const toggleAllColumns = () => {
    const collapse = !areAllColumnsCollapsed();
    const next: Record<string, boolean> = {};
    statusConfig.forEach((c) => { next[c.value] = collapse; });
    setCollapsedColumns(next);
    try {
      localStorage.setItem("admin_collapsed_columns", JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const [newSubmission, setNewSubmission] = useState({
    name: "",
    email: "",
    phone: "",
    amount: "",
    loan_type: "",
    loan_period: "",
  });
  const navigate = useNavigate();
  const { toast } = useToast();
  const { operator } = useOperator();
  useOperatorHeartbeat(operator);

  const saveStatusConfig = async (config: StatusConfig[], updatedBy = currentUserId) => {
    setStatusConfig(config);
    localStorage.setItem(STATUS_CONFIG_STORAGE_KEY, JSON.stringify(config));

    const { error } = await supabase
      .from("admin_status_config")
      .upsert({
        id: STATUS_CONFIG_ROW_ID,
        config: config as unknown as Json,
        updated_by: updatedBy,
      });

    if (error) {
      console.error("Error saving admin status config:", error);
      toast({
        title: "Nepavyko išsaugoti stulpelių",
        description: "Pakeitimas matomas šiame kompiuteryje, bet gali nesimatyti kolegoms.",
        variant: "destructive",
      });
    }
  };

  const fetchStatusConfig = async (updatedBy?: string | null) => {
    const { data, error } = await supabase
      .from("admin_status_config")
      .select("config")
      .eq("id", STATUS_CONFIG_ROW_ID)
      .maybeSingle();

    if (error) {
      console.error("Error fetching admin status config:", error);
      setStatusConfigLoaded(true);
      return;
    }

    const remoteConfig = normalizeStatusConfig(data?.config);
    // If there is any saved config (remote or local), trust it as-is.
    // Only seed defaults when there is nothing saved anywhere.
    const localConfig = readStatusConfigFromLocalStorage();
    const mergedConfig =
      remoteConfig.length > 0
        ? remoteConfig
        : localConfig.length > 0
          ? localConfig
          : DEFAULT_STATUS_CONFIG;

    setStatusConfig(mergedConfig);
    localStorage.setItem(STATUS_CONFIG_STORAGE_KEY, JSON.stringify(mergedConfig));
    setStatusConfigLoaded(true);

    if (JSON.stringify(remoteConfig) !== JSON.stringify(mergedConfig)) {
      await saveStatusConfig(mergedConfig, updatedBy ?? currentUserId);
    }
  };

  useEffect(() => {
    const unknownStatuses = Array.from(new Set(submissions.map((s) => s.status).filter(Boolean)))
      .filter((status) => !statusConfig.some((config) => config.value === status));

    if (!statusConfigLoaded || unknownStatuses.length === 0) return;

    const generated = unknownStatuses.map((status, index) => {
      const color = AVAILABLE_COLORS[(statusConfig.length + index) % AVAILABLE_COLORS.length];
      return {
        value: status,
        label: formatStatusLabel(status),
        color: color.color,
        borderColor: color.borderColor,
      };
    });
    const updated = [...statusConfig, ...generated];
    saveStatusConfig(updated);
  }, [submissions, statusConfig, statusConfigLoaded]);

  useEffect(() => {
    checkAuth();
  }, []);

  // Keyboard shortcuts: `/` or Ctrl/Cmd+K focuses search, Esc clears/blurs
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable = target && (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable
      );

      if ((e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      if (e.key === "/" && !isEditable) {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (e.key === "Escape") {
        if (document.activeElement === searchInputRef.current) {
          if (searchQuery) {
            setSearchQuery("");
          } else {
            searchInputRef.current?.blur();
          }
        }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [searchQuery]);

  // Persist stale pulse toggle preference
  useEffect(() => {
    try {
      localStorage.setItem("admin_stale_pulse_enabled", String(stalePulseEnabled));
    } catch {
      // ignore storage errors
    }
  }, [stalePulseEnabled]);


  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate("/admin-login");
      return;
    }
    
    // Check if user is approved
    const { data: profile } = await supabase
      .from("profiles")
      .select("approved")
      .eq("user_id", session.user.id)
      .single();
    
    if (!profile?.approved) {
      navigate("/admin-login");
      return;
    }
    
    setCurrentUserId(session.user.id);
    await fetchStatusConfig(session.user.id);
    
    // Fetch profiles for comment author display
    const { data: profilesData } = await supabase
      .from("profiles")
      .select("user_id, email, display_name")
      .eq("approved", true);
    
    // Cast to handle new column not yet in types
    const typedProfiles = (profilesData as unknown as { user_id: string; email: string; display_name?: string | null }[] | null) || [];
    setProfiles(typedProfiles);
    
    fetchSubmissions(typedProfiles);
    fetchReminders();
  };

  const fetchSubmissions = async (profilesList?: { user_id: string; email: string; display_name?: string | null }[]) => {
    setLoading(true);
    try {
      let activeData: Submission[] = [];
      let deletedData: Submission[] = [];

      // Load once and split in the browser. This avoids intermittent PostgREST 400s from
      // schema-cache/filter edge cases while keeping deleted cards out of the board.
      const loadAllSubmissions = async (select: string) => {
        const rows: Submission[] = [];
        const pageSize = 1000;
        for (let from = 0; ; from += pageSize) {
          const result = await supabase
            .from("contact_submissions")
            .select(select)
            .order("created_at", { ascending: false })
            .range(from, from + pageSize - 1);
          if (result.error) return { data: rows, error: result.error };
          const page = (result.data || []) as unknown as Submission[];
          rows.push(...page);
          if (page.length < pageSize) return { data: rows, error: null };
        }
      };

      const submissionsResult = await loadAllSubmissions(SUBMISSION_SELECT);

      if (submissionsResult.error) {
        // Last-resort fallback for browsers hitting an old API schema that does not know deleted_at yet.
        const legacyResult = await loadAllSubmissions(LEGACY_SUBMISSION_SELECT);

        if (legacyResult.error) throw legacyResult.error;

        activeData = ((legacyResult.data || []) as Submission[]).map((item) => ({
          ...item,
          deleted_at: null,
        }));
        deletedData = [];
      } else {
        const allLoaded = (submissionsResult.data || []) as Submission[];
        activeData = allLoaded.filter((item) => !item.deleted_at);
        deletedData = allLoaded.filter((item) => item.deleted_at);
      }

      setSubmissions(activeData);
      setDeletedSubmissions(deletedData);
      // Show the board immediately; comments load in parallel below.
      setLoading(false);

      const allSubmissions = [...activeData, ...deletedData];

      if (allSubmissions.length > 0) {
        const submissionIdChunks = chunkArray(allSubmissions.map(s => s.id), 150);
        const chunkResults = await Promise.all(
          submissionIdChunks.map((submissionIdChunk) =>
            supabase
              .from("submission_comments")
              .select("*")
              .in("submission_id", submissionIdChunk)
              .order("created_at", { ascending: true })
          )
        );
        const commentsData: Comment[] = [];
        for (const { data: chunkData, error: commentsError } of chunkResults) {
          if (commentsError) {
            console.warn("Error fetching submission comments:", commentsError);
            continue;
          }
          commentsData.push(...((chunkData || []) as Comment[]));
        }

        const profilesToUse = profilesList || profiles;
        
        const groupedComments: Record<string, Comment[]> = {};
        commentsData.forEach(comment => {
          const profile = profilesToUse.find(p => p.user_id === comment.user_id);
          const commentWithEmail: Comment = {
            ...comment,
            user_email: profile?.email || "Nežinomas",
            user_display_name: profile?.display_name || undefined
          };
          if (!groupedComments[comment.submission_id]) {
            groupedComments[comment.submission_id] = [];
          }
          groupedComments[comment.submission_id].push(commentWithEmail);
        });
        setComments(groupedComments);
      } else {
        setComments({});
      }
    } catch (error) {
      console.error("Error fetching submissions:", error);
      toast({
        title: "Klaida",
        description: "Nepavyko gauti užklausų sąrašo",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Fetch reminders for all submissions
  const fetchReminders = async () => {
    try {
      const { data, error } = await supabase
        .from("call_reminders")
        .select("*")
        .eq("completed", false)
        .order("call_date", { ascending: true });

      if (error) throw error;
      setReminders(data || []);
    } catch (error) {
      console.error("Error fetching reminders:", error);
    }
  };

  // Get reminders for a specific submission
  const getRemindersForSubmission = useMemo(() => {
    return (submissionId: string) => {
      return reminders.filter(r => r.submission_id === submissionId);
    };
  }, [reminders]);

  // ===== Lead'ai: Facebook (Meta webhook) + visi seni įrašai toje pačioje kortelėje =====
  const getSourceLabel = (s: Partial<Submission>) => {
    switch (s.source) {
      case "facebook_comment":
        return "FB komentaras";
      case "facebook":
        return "FB lead forma";
      case "autopaskolos":
        return "Autopaskolos.lt";
      case "autokopers":
        return "Auto Kopers LT";
      case "import":
        return "Importuota";
      default:
        return s.source || "Kilmė nenurodyta";
    }
  };

  // Tikra Meta kilmė – tik jei duomenų bazėje realiai yra brand/page_id/fb_lead_id
  const getOriginLabel = (s: Submission) => {
    const isMeta = s.source === "facebook" || s.source === "facebook_comment";
    if (isMeta) {
      if (s.brand === "autokopers") return "Meta: Auto Kopers LT";
      if (s.brand === "autopaskolos") return "Meta: Autopaskolos";
      if (s.page_id) return `Meta puslapis ${s.page_id}`;
    }
    return "Kilmė nenurodyta";
  };

  const hasRealMetaId = (s: Submission) => {
    const id = s.fb_lead_id?.trim() ?? "";
    return /^\d+$/.test(id) || /^fb_comment_\d+$/.test(id);
  };

  const isFacebookRecord = (s: Submission) =>
    (s.source === "facebook" || s.source === "facebook_comment") &&
    hasRealMetaId(s) &&
    Boolean(s.page_id);

  // Nuo šios datos nauji Facebook lead'ai rodomi ir bendrose paraiškose.
  // Senesni Facebook įrašai lieka tik Facebook skiltyje.
  const isLegacyFacebookRecord = (s: Submission) =>
    isFacebookRecord(s) && new Date(s.created_at).getTime() < FB_SHARED_FROM;

  const facebookLeads = useMemo(
    () => submissions.filter(isFacebookRecord),
    [submissions]
  );

  const brandOf = (s: Submission) => {
    if (s.brand === "autokopers" || s.page_id === "106074400938363") return "autokopers";
    if (s.brand === "autopaskolos" || s.page_id === "873404112522750") return "autopaskolos";
    return "other";
  };

  // TIK tikri Facebook/Meta lead'ai – seni administratoriniai įrašai čia nerodomi
  const leadCards = useMemo(() => {
    const q = leadSearch.trim().toLowerCase();
    const list = submissions.filter((s) => {
      if (!isFacebookRecord(s)) return false;
      if (fbBrandTab !== "all" && brandOf(s) !== fbBrandTab) return false;
      if (leadSourceFilter !== "all" && (s.source || "") !== leadSourceFilter) return false;
      if (leadStatusFilter !== "all" && s.status !== leadStatusFilter) return false;
      if (leadCampaignFilter !== "all" && (s.fb_campaign_name || "") !== leadCampaignFilter) return false;
      if (!q) return true;
      return [s.name, s.phone, s.email, s.amount, s.loan_type, s.fb_campaign_name, s.fb_ad_name, s.fb_form_name]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });

    const amountOf = (s: Submission) => {
      const n = parseFloat(String(s.amount || "").replace(/[^\d.,]/g, "").replace(",", "."));
      return Number.isFinite(n) ? n : -1;
    };

    return [...list].sort((a, b) => {
      switch (leadSort) {
        case "old":
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        case "amount":
          return amountOf(b) - amountOf(a);
        case "name":
          return (a.name || "").localeCompare(b.name || "", "lt");
        default:
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
    });
  }, [submissions, leadSearch, leadSourceFilter, leadStatusFilter, leadCampaignFilter, fbBrandTab, leadSort]);


  const availableCampaigns = useMemo(
    () =>
      Array.from(
        new Set(
          submissions
            .filter(isFacebookRecord)
            .map((s) => s.fb_campaign_name)
            .filter((v): v is string => Boolean(v && v.trim()))
        )
      ).sort(),
    [submissions]
  );

  const kopersLeadCards = useMemo(
    () => facebookLeads.filter((s) => brandOf(s) === "autokopers"),
    [facebookLeads]
  );

  const autopaskolosLeadCards = useMemo(
    () => facebookLeads.filter((s) => brandOf(s) === "autopaskolos"),
    [facebookLeads]
  );



  const availableSources = useMemo(
    () => Array.from(new Set(submissions.map((s) => s.source).filter(Boolean))) as string[],
    [submissions]
  );

  // Generate SMS link with follow-up message
  const getSmsLink = (phone: string) => {
    const encodedMessage = encodeURIComponent(FOLLOW_UP_MESSAGE);
    // Remove any non-digit characters except +
    const cleanPhone = phone.replace(/[^\d+]/g, '');
    return `sms:${cleanPhone}?body=${encodedMessage}`;
  };

  // Generate mailto link with follow-up message
  const getMailtoLink = (email: string) => {
    const subject = encodeURIComponent("Jūsų užklausa - AUTOPASKOLOS.LT");
    const body = encodeURIComponent(FOLLOW_UP_MESSAGE);
    return `mailto:${email}?subject=${subject}&body=${body}`;
  };

  // Refresh all data including reminders
  const refreshAllData = async () => {
    await fetchSubmissions();
    await fetchReminders();
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/admin-login");
  };

  const handleStatusChange = async (submissionId: string, newStatus: string) => {
    if (completionNeedsApproval(newStatus)) {
      const lead = submissions.find(s => s.id === submissionId);
      if (lead) setCompletionQueue([lead]);
      return;
    }
    try {
      const { error } = await supabase
        .from("contact_submissions")
        .update({ status: newStatus })
        .eq("id", submissionId);

      if (error) throw error;

      setSubmissions(prev =>
        prev.map(s => s.id === submissionId ? { ...s, status: newStatus } : s)
      );

      if (selectedSubmission?.id === submissionId) {
        setSelectedSubmission(prev => prev ? { ...prev, status: newStatus } : null);
      }

      toast({ title: "Statusas atnaujintas" });

      // Sync status change to Meta (fire-and-forget)
      syncToMeta({ type: "status_change", submission_id: submissionId, new_status: newStatus });

    } catch (error) {
      toast({
        title: "Klaida",
        description: "Nepavyko atnaujinti statuso",
        variant: "destructive",
      });
    }
  };

  const handleApproveCompletion = async (amount: string) => {
    const lead = completionQueue[0];
    if (!lead || completionSavingRef.current) return;
    completionSavingRef.current = true;
    setApprovingCompletion(true);
    try {
      const patch = approvedCompletionPatch(amount, true);
      const { data, error } = await supabase.from("contact_submissions")
        .update(patch).eq("id", lead.id).is("deleted_at", null).select("*").single();
      if (error || !data) throw error || new Error("Paraiška nerasta");
      const updated = data as Submission;
      setSubmissions(prev => prev.map(s => s.id === lead.id ? updated : s));
      setSelectedSubmission(prev => prev?.id === lead.id ? updated : prev);
      syncToMeta({ type: "status_change", submission_id: lead.id, new_status: "completed" });
      sendCompletedToMake(updated, lead.id);
      setCompletionQueue(prev => prev.filter(s => s.id !== lead.id));
      setFbSelected(prev => prev.filter(id => id !== lead.id));
      setFbBulkStatus("");
      toast({ title: "Suma patvirtinta – paraiška užbaigta" });
    } catch {
      toast({ title: "Klaida", description: "Nepavyko užbaigti paraiškos. Bandykite dar kartą.", variant: "destructive" });
    } finally {
      completionSavingRef.current = false;
      setApprovingCompletion(false);
    }
  };

  // Paraiškos sumos redagavimas
  const handleAmountSave = async (submissionId: string) => {
    const value = amountDraft.trim().slice(0, 20);
    setSavingAmount(true);
    try {
      const { error } = await supabase
        .from("contact_submissions")
        .update({ amount: value || null })
        .eq("id", submissionId);

      if (error) throw error;

      setSubmissions(prev => prev.map(s => s.id === submissionId ? { ...s, amount: value || null } : s));
      setSelectedSubmission(prev => prev && prev.id === submissionId ? { ...prev, amount: value || null } : prev);
      setEditingAmount(false);
      toast({ title: "Suma atnaujinta" });
    } catch {
      toast({ title: "Klaida", description: "Nepavyko atnaujinti sumos", variant: "destructive" });
    } finally {
      setSavingAmount(false);
    }
  };

  // Sumos redagavimo būsena priklauso konkrečiai paraiškai. Kai keičiasi
  // pasirinkta paraiška (langas uždaromas, atidaroma kita, perjungiama per
  // dublikatus arba įrašas perkeliamas į šiukšliadėžę), redagavimą atstatome,
  // kad ankstesnio kliento juodraštis niekada nenusirašytų naujam klientui.
  useEffect(() => {
    setEditingAmount(false);
    setAmountDraft("");
    setSavingAmount(false);
    setSheetTab("info");
    setNextActionDraft(selectedSubmission?.next_action || "");
  }, [selectedSubmission?.id]);




  // Masinis Facebook lead'ų perkėlimas į šiukšliadėžę
  const handleBulkDelete = async (ids: string[]) => {
    if (ids.length === 0) return;
    setFbBulkDeleting(true);
    try {
      const now = new Date().toISOString();
      const { error } = await supabase
        .from("contact_submissions")
        .update({ deleted_at: now })
        .in("id", ids);

      if (error) throw error;

      const moved = submissions.filter((s) => ids.includes(s.id));
      setSubmissions((prev) => prev.filter((s) => !ids.includes(s.id)));
      setDeletedSubmissions((prev) => [
        ...moved.map((s) => ({ ...s, deleted_at: now })),
        ...prev,
      ]);
      setFbSelected([]);

      toast({
        title: `Perkelta į šiukšliadėžę (${ids.length})`,
        description: "Įrašus galima atkurti šiukšliadėžės skirtuke",
      });
    } catch (error) {
      toast({
        title: "Klaida",
        description: "Nepavyko perkelti įrašų",
        variant: "destructive",
      });
    } finally {
      setFbBulkDeleting(false);
    }
  };

  // Masinis statuso keitimas pažymėtiems Facebook lead'ams
  const handleBulkStatusChange = async (ids: string[], newStatus: string) => {
    if (ids.length === 0 || !newStatus) return;
    if (completionNeedsApproval(newStatus)) {
      setCompletionQueue(submissions.filter(s => ids.includes(s.id)));
      return;
    }
    try {
      const { error } = await supabase
        .from("contact_submissions")
        .update({ status: newStatus })
        .in("id", ids);

      if (error) throw error;

      setSubmissions((prev) =>
        prev.map((s) => (ids.includes(s.id) ? { ...s, status: newStatus } : s))
      );
      setFbSelected([]);
      setFbBulkStatus("");
      toast({
        title: `Statusas pakeistas (${ids.length})`,
        description: statusConfig.find((s) => s.value === newStatus)?.label || newStatus,
      });

      // Užbaigimas vyksta tik per sumos patvirtinimo langą.
      ids.forEach((id) => {
        syncToMeta({ type: "status_change", submission_id: id, new_status: newStatus });
      });
    } catch (error) {
      toast({
        title: "Klaida",
        description: "Nepavyko pakeisti statuso",
        variant: "destructive",
      });
    }
  };


  // Soft delete - move to trash
  const handleDeleteSubmission = async (submissionId: string) => {
    try {
      const { error } = await supabase
        .from("contact_submissions")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", submissionId);

      if (error) throw error;

      const deletedSubmission = submissions.find(s => s.id === submissionId);
      if (deletedSubmission) {
        setSubmissions(prev => prev.filter(s => s.id !== submissionId));
        setDeletedSubmissions(prev => [{ ...deletedSubmission, deleted_at: new Date().toISOString() }, ...prev]);
      }
      setSelectedSubmission(null);

      toast({
        title: "Perkelta į šiukšliadėžę",
        description: "Paraiška bus ištrinta po 3 mėnesių",
      });
    } catch (error) {
      toast({
        title: "Klaida",
        description: "Nepavyko perkelti į šiukšliadėžę",
        variant: "destructive",
      });
    }
  };

  // Restore from trash
  const handleRestoreSubmission = async (submissionId: string) => {
    try {
      const { error } = await supabase
        .from("contact_submissions")
        .update({ deleted_at: null })
        .eq("id", submissionId);

      if (error) throw error;

      const restoredSubmission = deletedSubmissions.find(s => s.id === submissionId);
      if (restoredSubmission) {
        setDeletedSubmissions(prev => prev.filter(s => s.id !== submissionId));
        setSubmissions(prev => [{ ...restoredSubmission, deleted_at: null }, ...prev]);
      }

      toast({
        title: "Paraiška atkurta",
      });
    } catch (error) {
      toast({
        title: "Klaida",
        description: "Nepavyko atkurti paraiškos",
        variant: "destructive",
      });
    }
  };

  // Permanent delete
  const handlePermanentDelete = async (submissionId: string) => {
    try {
      await supabase
        .from("submission_comments")
        .delete()
        .eq("submission_id", submissionId);

      const { error } = await supabase
        .from("contact_submissions")
        .delete()
        .eq("id", submissionId);

      if (error) throw error;

      setDeletedSubmissions(prev => prev.filter(s => s.id !== submissionId));
      setComments(prev => {
        const newComments = { ...prev };
        delete newComments[submissionId];
        return newComments;
      });

      toast({
        title: "Ištrinta visam laikui",
      });
    } catch (error) {
      toast({
        title: "Klaida",
        description: "Nepavyko ištrinti paraiškos",
        variant: "destructive",
      });
    }
  };

  const handleAddSubmission = async () => {
    // Input validation schema
    const submissionSchema = z.object({
      name: z.string().trim().max(100, "Vardas per ilgas").optional().or(z.literal("")),
      email: z.string().trim().email("Neteisingas el. paštas").max(255),
      phone: z.string().trim().min(6, "Neteisingas telefonas").max(20, "Telefonas per ilgas"),
      amount: z.string().trim().max(20).optional().or(z.literal("")),
      loan_type: z.string().trim().max(50).optional().or(z.literal("")),
      loan_period: z.string().trim().max(50).optional().or(z.literal("")),
    });

    const parsed = submissionSchema.safeParse(newSubmission);
    if (!parsed.success) {
      toast({
        title: "Klaida",
        description: parsed.error.errors[0]?.message ?? "Neteisingi duomenys",
        variant: "destructive",
      });
      return;
    }

    setAddingSubmission(true);
    try {
      const { data, error } = await supabase
        .from("contact_submissions")
        .insert({
          name: newSubmission.name || null,
          email: newSubmission.email,
          phone: newSubmission.phone,
          amount: newSubmission.amount || null,
          loan_type: newSubmission.loan_type || null,
          loan_period: newSubmission.loan_period || null,
          status: "new",
        })
        .select()
        .single();

      if (error) throw error;

      setSubmissions(prev => [data, ...prev]);
      setNewSubmission({
        name: "",
        email: "",
        phone: "",
        amount: "",
        loan_type: "",
        loan_period: "",
      });
      setAddDialogOpen(false);

      toast({
        title: "Klientas pridėtas",
      });
    } catch (error) {
      toast({
        title: "Klaida",
        description: "Nepavyko pridėti kliento",
        variant: "destructive",
      });
    } finally {
      setAddingSubmission(false);
    }
  };

  const shareSubmission = async (submission: Submission) => {
    const statusName = statusConfig.find((c) => c.value === submission.status)?.label || submission.status || "-";
    const cs = comments[submission.id] || [];
    const last = cs.length > 0 ? cs[cs.length - 1] : null;
    const lines = [
      `Klientas: ${submission.name || "Nežinomas"}`,
      `Tel.: ${submission.phone || "-"}`,
      submission.email && !submission.email.includes("no-email") ? `El. paštas: ${submission.email}` : "",
      submission.amount ? `Suma: ${submission.amount}€` : "",
      submission.loan_type ? `Tipas: ${submission.loan_type}` : "",
      submission.loan_period ? `Terminas: ${submission.loan_period}` : "",
      `Statusas: ${statusName}`,
      `Komentarų: ${cs.length}`,
      last ? `Paskutinis komentaras: ${parseOperatorTag(last.comment).body}${parseOperatorTag(last.comment).operator ? ` (${parseOperatorTag(last.comment).operator})` : ""}` : "",
    ].filter(Boolean);
    const text = lines.join("\n");
    try {
      if (navigator.share) {
        await navigator.share({ title: submission.name || "Klientas", text });
        return;
      }
      await navigator.clipboard.writeText(text);
      toast({ title: "Nukopijuota", description: "Kliento info paruošta įklijuoti" });
    } catch {
      /* user cancelled share */
    }
  };

  const updateSubmissionFields = async (id: string, patch: Partial<Submission>) => {
    const { error } = await supabase.from("contact_submissions").update(patch as never).eq("id", id);
    if (error) { toast({ title: "Nepavyko išsaugoti", variant: "destructive" }); return false; }
    setSubmissions((prev) => prev.map((x) => (x.id === id ? { ...x, ...patch } : x)));
    setSelectedSubmission((prev) => (prev && prev.id === id ? { ...prev, ...patch } : prev));
    return true;
  };

  const handleHandoff = async (sub: Submission, recipient: HandoffRecipient) => {
    if (!currentUserId || !operator || handingOff) return;
    setHandingOff(true);
    const { patch, comment } = createClientHandoff(recipient);
    const commentText = tagCommentWithOperator(comment, operator);
    try {
      const { error } = await supabase.rpc("handoff_client", { p_submission_id: sub.id, p_recipient: recipient, p_operator: operator });
      if (error) throw error;
      setSubmissions(prev => prev.map(item => item.id === sub.id ? { ...item, ...patch } : item));
      setSelectedSubmission(prev => prev?.id === sub.id ? { ...prev, ...patch } : prev);
      if (selectedSubmissionRef.current?.id === sub.id) setNextActionDraft(patch.next_action);
      const [commentResult] = await Promise.all([
        supabase.from("submission_comments").select("*").eq("submission_id", sub.id).order("created_at", { ascending: true }),
        fetchReminders(),
      ]);
      if (commentResult.error) throw commentResult.error;
      setComments(prev => ({
        ...prev,
        [sub.id]: (commentResult.data || []).map(row => {
          const profile = profiles.find(p => p.user_id === row.user_id);
          return { ...row, user_email: profile?.email || "Nežinomas", user_display_name: profile?.display_name || undefined };
        }),
      }));
      syncToMeta({ type: "comment", submission_id: sub.id, comment: commentText });
      toast({ title: `Perduota perskambinti: ${recipient}`, description: "Kolegai sukurtas priminimas po 30 min. Esamas neužbaigtas perdavimo priminimas nekartojamas." });
    } catch {
      toast({ title: "Nepavyko užbaigti perdavimo", description: "Patikrinkite kliento priskyrimą prieš bandydami dar kartą.", variant: "destructive" });
    } finally {
      setHandingOff(false);
    }
  };

  useEffect(() => {
    if (!currentUserId) return;
    const channel = supabase.channel("client-handoff-updates")
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "contact_submissions" }, (payload) => {
        const row = payload.new as Submission;
        if (!row.id) return;
        setSubmissions((prev) => prev.map((s) => s.id === row.id ? { ...s, ...row } : s));
        setSelectedSubmission((prev) => prev?.id === row.id ? { ...prev, ...row } : prev);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "call_reminders" }, () => { void fetchReminders(); })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [currentUserId]);

  const handleNoAnswer = async (sub: Submission) => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    await handleAddComment(sub.id, `📵 Paskambinta ${hh}:${mm} – neatsiliepė`);
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const ymd = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`;
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("call_reminders").insert({
      submission_id: sub.id,
      user_id: u.user?.id as string,
      call_date: ymd,
      call_time: `${hh}:${mm}`,
      notes: tagCommentWithOperator("Perskambinti – neatsiliepė", operator) || null,
    });
    if (error) { toast({ title: "Nepavyko sukurti priminimo", variant: "destructive" }); return; }
    toast({ title: "Užfiksuota: neatsiliepė", description: `Priminimas rytoj ${hh}:${mm}` });
    fetchReminders();
  };

  const handleAddComment = async (submissionId: string, text?: string) => {
    const rawText = (text ?? newComments[submissionId] ?? "").trim();
    if (!rawText || !currentUserId) return;

    const commentText = tagCommentWithOperator(rawText, operator);

    setSubmittingComment(submissionId);
    try {
      const { data, error } = await supabase
        .from("submission_comments")
        .insert({ 
          submission_id: submissionId, 
          comment: commentText,
          user_id: currentUserId
        })
        .select()
        .single();

      if (error) throw error;

      const profile = profiles.find(p => p.user_id === currentUserId);
      const commentWithEmail: Comment = {
        ...data,
        user_email: profile?.email || "Nežinomas",
        user_display_name: profile?.display_name || undefined
      };

      setComments((prev) => ({
        ...prev,
        [submissionId]: [...(prev[submissionId] || []), commentWithEmail],
      }));
      setNewComments((prev) => ({ ...prev, [submissionId]: "" }));

      toast({ title: "Komentaras pridėtas" });

      // Sync comment to Meta (fire-and-forget)
      syncToMeta({ type: "comment", submission_id: submissionId, comment: commentText });
    } catch (error) {
      toast({
        title: "Klaida",
        description: "Nepavyko pridėti komentaro",
        variant: "destructive",
      });
    } finally {
      setSubmittingComment(null);
    }
  };

  const handleCommentChange = (submissionId: string, value: string) => {
    if (value.endsWith("\n")) {
      const cleaned = value.replace(/\n+$/g, "");
      setNewComments((prev) => ({ ...prev, [submissionId]: cleaned }));
      if (cleaned.trim()) {
        handleAddComment(submissionId, cleaned);
      }
      return;
    }

    setNewComments((prev) => ({ ...prev, [submissionId]: value }));
  };

  const handleCommentKeyDown = (e: React.KeyboardEvent, submissionId: string) => {
    const code = (e as unknown as { code?: string }).code;
    if ((e.key === "Enter" || code === "NumpadEnter") && !e.shiftKey) {
      e.preventDefault();
      handleAddComment(submissionId);
    }
  };

  // Live comment sync between staff (Aivaras / Paulina)
  const profilesRef = useRef(profiles);
  profilesRef.current = profiles;
  useEffect(() => {
    const channel = supabase
      .channel("submission-comments-live")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "submission_comments" }, (payload) => {
        const row = payload.new as Comment;
        const profile = profilesRef.current.find((p) => p.user_id === row.user_id);
        const c: Comment = { ...row, user_email: profile?.email || "Nežinomas", user_display_name: profile?.display_name || undefined };
        setComments((prev) => {
          const list = prev[row.submission_id] || [];
          if (list.some((x) => x.id === row.id)) return prev;
          return { ...prev, [row.submission_id]: [...list, c] };
        });
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "submission_comments" }, (payload) => {
        const id = (payload.old as { id?: string })?.id;
        if (!id) return;
        setComments((prev) => {
          const next: typeof prev = {};
          for (const [k, v] of Object.entries(prev)) next[k] = v.filter((x) => x.id !== id);
          return next;
        });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const handleDeleteComment = async (commentId: string, submissionId: string) => {
    try {
      const { error } = await supabase
        .from("submission_comments")
        .delete()
        .eq("id", commentId);

      if (error) throw error;

      setComments(prev => ({
        ...prev,
        [submissionId]: prev[submissionId].filter(c => c.id !== commentId)
      }));

      toast({
        title: "Komentaras ištrintas",
      });
    } catch (error) {
      toast({
        title: "Klaida",
        description: "Nepavyko ištrinti komentaro",
        variant: "destructive",
      });
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString("lt-LT", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatShortDate = (dateString: string) => {
    return new Date(dateString).toLocaleString("lt-LT", {
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Calculate quick filter counts
  const quickFilterCounts = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = today.toISOString().split('T')[0];
    
    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);
    
    const threeDaysAgo = new Date(today);
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
    
    const todayCount = submissions.filter(s => {
      if (isLegacyFacebookRecord(s)) return false;
      const created = new Date(s.created_at);
      created.setHours(0, 0, 0, 0);
      return created.getTime() === today.getTime();
    }).length;
    
    const weekCount = submissions.filter(s => {
      if (isLegacyFacebookRecord(s)) return false;
      const created = new Date(s.created_at);
      return created >= weekAgo;
    }).length;
    
    
    const withRemindersCount = submissions.filter(s => 
      reminders.some(r => r.submission_id === s.id && !r.completed)
    ).length;
    
    const noContactCount = submissions.filter(s => {
      if (s.status !== 'new' || isLegacyFacebookRecord(s)) return false;
      const created = new Date(s.created_at);
      return created < threeDaysAgo;
    }).length;

    const staleCount = submissions.filter(s => {
      if (INACTIVE_STATUSES.has(s.status)) return false;
      if (isLegacyFacebookRecord(s)) return false;
      const snoozedUntil = snoozeMap[s.id];
      if (snoozedUntil && Date.now() < snoozedUntil) return false;
      const sComments = comments[s.id] || [];
      if (sComments.length > 0) return false;
      return (Date.now() - new Date(s.created_at).getTime()) >= 24 * 60 * 60 * 1000;
    }).length;
    
    const recentCommentsCount = submissions.filter(s => {
      const sComments = comments[s.id] || [];
      if (sComments.length === 0) return false;
      const last = Math.max(...sComments.map(c => new Date(c.created_at).getTime()));
      return Date.now() - last <= 24 * 60 * 60 * 1000;
    }).length;

    return {
      today: todayCount,
      week: weekCount,
      withReminders: withRemindersCount,
      noContact: noContactCount,
      stale: staleCount,
      recentComments: recentCommentsCount,
    };
  }, [submissions, reminders, snoozeMap, comments]);

  const getSubmissionsByStatus = (status: string) => {
    const query = normalizeSearchText(searchQuery.trim());
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);
    
    const threeDaysAgo = new Date(today);
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
    
    return submissions.filter(s => {
      if (s.status !== status) return false;
      // Senesni Meta/Facebook lead'ai tvarkomi tik Facebook skiltyje
      if (isLegacyFacebookRecord(s)) return false;

      if (assignedFilter !== "all") {
        if (assignedFilter === "none" ? !!s.assigned_to : s.assigned_to !== assignedFilter) return false;
      }
      if (tagFilter !== "all" && !(s.tags || []).includes(tagFilter)) return false;


      
      
      // Apply quick filter only when search is empty, so client search always scans all active clients
      if (quickFilter && !query) {
        const created = new Date(s.created_at);
        
        if (quickFilter === 'today') {
          created.setHours(0, 0, 0, 0);
          if (created.getTime() !== today.getTime()) return false;
        } else if (quickFilter === 'week') {
          if (created < weekAgo) return false;
        } else if (quickFilter === 'withReminders') {
          if (!reminders.some(r => r.submission_id === s.id && !r.completed)) return false;
        } else if (quickFilter === 'stale') {
          if (INACTIVE_STATUSES.has(s.status)) return false;
          const snoozedUntil = snoozeMap[s.id];
          if (snoozedUntil && Date.now() < snoozedUntil) return false;
          const sComments = comments[s.id] || [];
          if (sComments.length > 0) return false;
          if (Date.now() - new Date(s.created_at).getTime() < 24 * 60 * 60 * 1000) return false;
        } else if (quickFilter === 'noContact') {
          if (s.status !== 'new' || created >= threeDaysAgo) return false;
        } else if (quickFilter === 'recentComments') {
          const sComments = comments[s.id] || [];
          if (sComments.length === 0) return false;
          const last = Math.max(...sComments.map(c => new Date(c.created_at).getTime()));
          if (Date.now() - last > 24 * 60 * 60 * 1000) return false;
        }
      }
      
      // "Mano diena" filter — only cards that belong to the current operator
      if (myDayOnly && !query) {
        const sComments = comments[s.id] || [];
        const tagged = sComments
          .map(c => parseOperatorTag(c.comment).operator)
          .filter((op): op is string => !!op);
        const mine = tagged.some(op => op === operator);
        const someoneElse = tagged.some(op => op !== operator);
        // If another operator already worked on this card and I haven't — hide it
        if (someoneElse && !mine) return false;
        const hasReminder = reminders.some(r => r.submission_id === s.id && !r.completed);
        if (!mine && !hasReminder) return false;
      }


      // Apply search query
      if (!query) return true;
      return (
        normalizeSearchText(s.name).includes(query) ||
        normalizeSearchText(s.email).includes(query) ||
        normalizeSearchText(s.phone).includes(query) ||
        normalizeSearchText(s.loan_type).includes(query)
      );
    }).sort((a, b) => {
      if (quickFilter !== 'recentComments' || query) return 0;
      const lastOf = (id: string) => {
        const c = comments[id] || [];
        return c.length ? Math.max(...c.map(x => new Date(x.created_at).getTime())) : 0;
      };
      return lastOf(b.id) - lastOf(a.id);
    });
  };


  const handleDragStart = (e: React.DragEvent, submissionId: string) => {
    setDraggedSubmission(submissionId);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", submissionId);
  };

  const handleDragEnd = () => {
    setDraggedSubmission(null);
    setDragOverColumn(null);
  };

  const handleDragOver = (e: React.DragEvent, status: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverColumn(status);
  };

  const handleDragLeave = () => {
    setDragOverColumn(null);
  };

  const handleDrop = async (e: React.DragEvent, newStatus: string) => {
    e.preventDefault();
    const submissionId = e.dataTransfer.getData("text/plain");
    setDragOverColumn(null);
    setDraggedSubmission(null);

    const submission = submissions.find(s => s.id === submissionId);
    if (!submission || submission.status === newStatus) return;

    await handleStatusChange(submissionId, newStatus);
  };

  const handleAddColumn = async () => {
    if (!newColumnName.trim()) {
      toast({
        title: "Klaida",
        description: "Įveskite kolonėlės pavadinimą",
        variant: "destructive",
      });
      return;
    }

    const value = newColumnName.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");
    
    if (statusConfig.some(s => s.value === value)) {
      toast({
        title: "Klaida",
        description: "Tokia kolonėlė jau egzistuoja",
        variant: "destructive",
      });
      return;
    }

    const newStatus: StatusConfig = {
      value,
      label: newColumnName.trim(),
      color: newColumnColor.color,
      borderColor: newColumnColor.borderColor,
    };

    const updatedConfig = [...statusConfig, newStatus];
    await saveStatusConfig(updatedConfig);
    
    setNewColumnName("");
    setNewColumnColor(AVAILABLE_COLORS[0]);
    setAddColumnDialogOpen(false);
    
    toast({
      title: "Kolonėlė pridėta",
    });
  };

  const handleDeleteColumn = async (columnValue: string) => {
    const column = statusConfig.find(s => s.value === columnValue);
    if (!column) return;

    const updatedConfig = statusConfig.filter(s => s.value !== columnValue);
    if (updatedConfig.length === 0) {
      toast({
        title: "Negalima ištrinti",
        description: "Turi likti bent viena kolonėlė.",
        variant: "destructive",
      });
      return;
    }

    // Move any submissions (active or trashed) with this status to the first remaining column
    const fallbackStatus = updatedConfig.find(s => !completionNeedsApproval(s.value))?.value;
    const affected = [
      ...submissions.filter(s => s.status === columnValue),
      ...deletedSubmissions.filter(s => s.status === columnValue),
    ];

    if (affected.length > 0) {
      if (!fallbackStatus) {
        toast({ title: "Negalima ištrinti", description: "Pirmiausia patvirtinkite klientų sumas ir perkelkite juos į „Užbaigti“.", variant: "destructive" });
        return;
      }
      const ids = affected.map(s => s.id);
      const { error: moveError } = await supabase
        .from("contact_submissions")
        .update({ status: fallbackStatus })
        .in("id", ids);

      if (moveError) {
        toast({
          title: "Klaida",
          description: "Nepavyko perkelti paraiškų iš kolonėlės.",
          variant: "destructive",
        });
        return;
      }

      setSubmissions(prev => prev.map(s => s.status === columnValue ? { ...s, status: fallbackStatus } : s));
      setDeletedSubmissions(prev => prev.map(s => s.status === columnValue ? { ...s, status: fallbackStatus } : s));
    }

    await saveStatusConfig(updatedConfig);

    toast({
      title: `Kolonėlė "${column.label}" ištrinta`,
      description: affected.length > 0 ? `Perkelta ${affected.length} paraiška(-ų) į "${updatedConfig.find(s => s.value === fallbackStatus)?.label}".` : undefined,
    });
  };

  const handleRenameColumn = async (columnValue: string) => {
    const newLabel = editingColumnLabel.trim();
    if (!newLabel) {
      toast({ title: "Klaida", description: "Pavadinimas negali būti tuščias", variant: "destructive" });
      return;
    }
    const updatedConfig = statusConfig.map(s =>
      s.value === columnValue ? { ...s, label: newLabel } : s
    );
    await saveStatusConfig(updatedConfig);
    setEditingColumn(null);
    setEditingColumnLabel("");
    toast({ title: "Kortelė pervadinta", description: newLabel });
  };

  const handleChangeColumnColor = async (columnValue: string, color: typeof AVAILABLE_COLORS[number]) => {
    const updatedConfig = statusConfig.map(s =>
      s.value === columnValue ? { ...s, color: color.color, borderColor: color.borderColor } : s
    );
    await saveStatusConfig(updatedConfig);
  };

  const exportContactsToExcel = (subs: any[], sheetName: string, filename: string, mode: "contacts" | "full" = "contacts") => {
    if (!subs.length) {
      toast({ title: "Nėra įrašų", description: "Nėra ką eksportuoti.", variant: "destructive" });
      return;
    }
    const header = mode === "contacts"
      ? ["Vardas", "Pavardė", "Telefonas", "El. paštas", "Suma (€)", "Šaltinis", "Statusas", "Data"]
      : ["Vardas", "Pavardė", "Telefonas", "El. paštas", "Suma (€)", "Terminas (mėn.)", "Paskirtis", "Šaltinis", "Statusas", "Miestas", "Data"];
    const rows = [
      header,
      ...subs.map(s => {
        const parts = (s.name || "").trim().split(/\s+/);
        const first = parts[0] || "";
        const last = parts.slice(1).join(" ");
        const statusLabel = statusConfig.find(c => c.value === s.status)?.label || s.status || "";
        const date = s.created_at ? new Date(s.created_at).toLocaleDateString("lt-LT") : "";
        if (mode === "contacts") {
          return [first, last, s.phone || "", s.email || "", s.loan_amount ?? "", s.source || "", statusLabel, date];
        }
        return [first, last, s.phone || "", s.email || "", s.loan_amount ?? "", s.loan_term ?? "", s.purpose || "", s.source || "", statusLabel, s.city || "", date];
      }),
    ];
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = mode === "contacts"
      ? [{ wch: 14 }, { wch: 14 }, { wch: 15 }, { wch: 26 }, { wch: 10 }, { wch: 10 }, { wch: 18 }, { wch: 12 }]
      : [{ wch: 14 }, { wch: 14 }, { wch: 15 }, { wch: 26 }, { wch: 10 }, { wch: 10 }, { wch: 18 }, { wch: 10 }, { wch: 18 }, { wch: 14 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31) || "Duomenys");
    XLSX.writeFile(wb, filename);
    toast({ title: "Eksportuota", description: `${subs.length} įrašų → ${filename}` });
  };




  const handleMoveColumn = async (columnValue: string, direction: -1 | 1) => {
    const idx = statusConfig.findIndex(s => s.value === columnValue);
    if (idx < 0) return;
    const newIdx = idx + direction;
    if (newIdx < 0 || newIdx >= statusConfig.length) return;
    const updated = [...statusConfig];
    [updated[idx], updated[newIdx]] = [updated[newIdx], updated[idx]];
    await saveStatusConfig(updated);
  };

  const handleResetColumns = async () => {
    await saveStatusConfig(DEFAULT_STATUS_CONFIG);
    toast({
      title: "Kolonėlės atstatytos",
      description: "Rodomi numatytieji stulpeliai visuose kompiuteriuose.",
    });
  };

  const renderLeadKanban = (leads: Submission[]) => {
    const columns = statusConfig.map((colConfig) => {
      const all = leads
        .filter((s) => s.status === colConfig.value)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      const limit = fbColumnLimits[colConfig.value] ?? 20;
      return { colConfig, items: all.slice(0, limit), total: all.length };
    });

    return (
      <div className="flex flex-col gap-4 lg:flex-row lg:gap-3 lg:overflow-x-auto pb-4 -mx-1 px-1">
        {columns.map(({ colConfig, items, total }) => {
          const isDropTarget = dragOverColumn === colConfig.value;
          return (
            <div
              key={colConfig.value}
              className={`flex-shrink-0 w-full lg:w-72 bg-card/50 rounded-xl border transition-all duration-200 ${
                isDropTarget ? "ring-2 ring-primary ring-offset-2 bg-primary/5" : "hover:bg-card/80"
              }`}
              onDragOver={(e) => handleDragOver(e, colConfig.value)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, colConfig.value)}
            >
              <div className="p-3 border-b flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-3 h-3 rounded-full shrink-0 ${colConfig.color}`} />
                  <span className="font-semibold text-[13px] whitespace-nowrap tracking-tight">{colConfig.label}</span>
                </div>
                <Badge variant="outline" className="text-xs font-bold border-0 bg-muted">
                  {total}
                </Badge>
              </div>

              <div className="p-2 space-y-2 lg:max-h-[calc(100vh-300px)] overflow-y-auto">
                {items.length === 0 ? (
                  <div
                    className={`text-center py-6 lg:py-10 text-muted-foreground text-sm border-2 border-dashed rounded-xl mx-1 ${
                      isDropTarget ? "border-primary bg-primary/5" : "border-muted-foreground/20"
                    }`}
                  >
                    {isDropTarget ? "✓ Paleiskite čia" : "Nėra lead'ų"}
                  </div>
                ) : (
                  items.map((submission) => {
                    const leadComments = comments[submission.id] || [];
                    const hasPhone = !!submission.phone && submission.phone !== "N/A";
                    return (
                      <Card
                        key={submission.id}
                        className={`cursor-grab border-0 shadow-sm bg-card group transition-all duration-200 ${
                          draggedSubmission === submission.id
                            ? "opacity-50 scale-95 rotate-1 shadow-lg"
                            : "hover:-translate-y-0.5 hover:shadow-md"
                        }`}
                        draggable
                        onDragStart={(e) => handleDragStart(e, submission.id)}
                        onDragEnd={handleDragEnd}
                        onClick={() => setSelectedSubmission(submission)}
                      >
                        <CardContent className="p-3 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <GripVertical className="h-3.5 w-3.5 text-muted-foreground/20 group-hover:text-muted-foreground/50 transition-colors shrink-0" />
                              <span className="font-semibold text-sm break-words whitespace-normal">
                                {submission.name || "Nežinomas"}
                              </span>
                            </div>
                            {submission.fb_platform && (
                              <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 shrink-0 capitalize">
                                {submission.fb_platform}
                              </Badge>
                            )}
                          </div>

                          <div className="flex items-center gap-1">
                            {hasPhone ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 px-2 text-xs font-medium text-primary hover:bg-primary/10 -ml-2"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  window.location.href = `tel:${submission.phone}`;
                                }}
                              >
                                <Phone className="h-3.5 w-3.5 mr-1.5" />
                                {submission.phone}
                              </Button>
                            ) : (
                              <span className="text-xs text-muted-foreground">be numerio</span>
                            )}
                            {hasPhone && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 lg:h-7 lg:w-7 p-0 text-muted-foreground hover:text-primary lg:opacity-0 lg:group-hover:opacity-100 transition-opacity"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigator.clipboard.writeText(submission.phone);
                                  toast({ title: "Nukopijuota!", description: submission.phone });
                                }}
                              >
                                <Copy className="h-3 w-3" />
                              </Button>
                            )}
                          </div>

                          {submission.fb_campaign_name && (
                            <p className="text-[10px] text-muted-foreground break-words">
                              {submission.fb_campaign_name}
                            </p>
                          )}

                          <div className="flex items-center justify-between pt-2 border-t border-border/50">
                            <span className="text-[10px] text-muted-foreground">
                              {formatShortDate(submission.created_at)}
                            </span>
                            <div className="flex items-center gap-2">
                              {leadComments.length > 0 && (
                                <div className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
                                  <MessageSquare className="h-3 w-3" />
                                  <span className="font-medium">{leadComments.length}</span>
                                </div>
                              )}
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteSubmission(submission.id);
                                }}
                                title="Perkelti į šiukšliadėžę"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })
                )}
                {total > items.length && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() =>
                      setFbColumnLimits((prev) => ({
                        ...prev,
                        [colConfig.value]: (prev[colConfig.value] ?? 20) + 20,
                      }))
                    }
                  >
                    Rodyti daugiau ({total - items.length})
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderClientColumn = (

    title: string,
    leads: Submission[],
    colorClass: string,
    borderClass: string
  ) => {
    const visible = leads.slice(0, fbVisibleCount);
    const visibleIds = visible.map((s) => s.id);
    const selectedHere = fbSelected.filter((id) => visibleIds.includes(id));
    const allSelected = visibleIds.length > 0 && selectedHere.length === visibleIds.length;

    const toggleOne = (id: string) =>
      setFbSelected((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    const toggleExpand = (id: string) =>
      setFbExpanded((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );

    return (
      <Card className="flex flex-col h-full">
        <div className={`px-3 py-2.5 border-b ${borderClass} bg-muted/30 space-y-2`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-sm flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${colorClass}`} />
              {title}
            </h3>
            <Badge variant="secondary" className="text-xs">
              {leads.length}
            </Badge>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs"
              onClick={() =>
                setFbSelected((prev) =>
                  allSelected
                    ? prev.filter((id) => !visibleIds.includes(id))
                    : Array.from(new Set([...prev, ...visibleIds]))
                )
              }
              disabled={visibleIds.length === 0}
            >
              {allSelected ? "Nužymėti" : "Pažymėti rodomus"}
            </Button>
            {selectedHere.length > 0 && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button size="sm" variant="destructive" className="h-7 text-xs" disabled={fbBulkDeleting}>
                    {fbBulkDeleting ? (
                      <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5 mr-1" />
                    )}
                    Ištrinti ({selectedHere.length})
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Perkelti į šiukšliadėžę?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Pažymėti {selectedHere.length} įrašai bus perkelti į šiukšliadėžę. Juos galėsite atkurti.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Atšaukti</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => handleBulkDelete(selectedHere)}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Perkelti
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            {selectedHere.length > 0 && (
              <Select
                value={fbBulkStatus}
                onValueChange={(v) => {
                  setFbBulkStatus(v);
                  handleBulkStatusChange(selectedHere, v);
                }}
              >
                <SelectTrigger className="h-7 w-[190px] text-xs">
                  <SelectValue placeholder={`Keisti statusą (${selectedHere.length})`} />
                </SelectTrigger>
                <SelectContent>
                  {statusConfig.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>

        <CardContent className="p-2 flex-1 space-y-1.5 overflow-y-auto max-h-[calc(100vh-300px)]">
          {leads.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground text-sm border-2 border-dashed rounded-xl">
              Įrašų kol kas nėra
            </div>
          ) : (
            <>
              {visible.map((submission) => {
                const leadComments = comments[submission.id] || [];
                const isOpen = fbExpanded.includes(submission.id);
                const isSelected = fbSelected.includes(submission.id);
                const statusLabel =
                  statusConfig.find((s) => s.value === submission.status)?.label || submission.status;

                return (
                  <div
                    key={submission.id}
                    className={`rounded-lg border transition-colors ${
                      isSelected ? "border-primary bg-primary/5" : "bg-card"
                    }`}
                  >
                    {/* Kompaktiška eilutė */}
                    <div className="flex items-center gap-2 p-2">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleOne(submission.id)}
                        className="h-4 w-4 shrink-0 accent-primary cursor-pointer"
                        aria-label="Pažymėti įrašą"
                      />
                      <button
                        type="button"
                        onClick={() => toggleExpand(submission.id)}
                        className="flex-1 min-w-0 text-left"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm break-words whitespace-normal">
                            {submission.name || "Nežinomas"}
                          </span>
                          {leadComments.length > 0 && (
                            <span className="text-[10px] text-muted-foreground flex items-center gap-0.5 shrink-0">
                              <MessageSquare className="h-3 w-3" />
                              {leadComments.length}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                          <span className="truncate">
                            {submission.phone && submission.phone !== "N/A"
                              ? submission.phone
                              : "be numerio"}
                          </span>
                          <span className="shrink-0">{formatShortDate(submission.created_at)}</span>
                        </div>
                      </button>
                      <Badge variant="outline" className="text-[10px] shrink-0 hidden sm:inline-flex">
                        {statusLabel}
                      </Badge>
                      {submission.phone && submission.phone !== "N/A" && (
                        <Button asChild size="icon" variant="ghost" className="h-7 w-7 shrink-0">
                          <a href={`tel:${submission.phone}`} aria-label="Skambinti">
                            <Phone className="h-3.5 w-3.5" />
                          </a>
                        </Button>
                      )}
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
                            aria-label="Ištrinti"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Perkelti į šiukšliadėžę?</AlertDialogTitle>
                            <AlertDialogDescription>
                              {submission.name || "Šis įrašas"} bus perkeltas į šiukšliadėžę ir jį galėsite atkurti.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Atšaukti</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDeleteSubmission(submission.id)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              Perkelti
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                      <button
                        type="button"
                        onClick={() => toggleExpand(submission.id)}
                        className="shrink-0 text-muted-foreground"
                        aria-label="Išskleisti"
                      >
                        {isOpen ? (
                          <PanelTopClose className="h-4 w-4" />
                        ) : (
                          <PanelTopOpen className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    {/* Išskleista informacija */}
                    {isOpen && (
                      <div className="px-2 pb-2 space-y-2.5 border-t pt-2.5">
                        <div className="flex flex-wrap gap-1">
                          <Badge variant="secondary" className="text-[10px]">
                            {getSourceLabel(submission)}
                          </Badge>
                          <Badge variant="outline" className="text-[10px] font-normal">
                            {getOriginLabel(submission)}
                          </Badge>
                          {submission.fb_platform && (
                            <Badge variant="outline" className="text-[10px] font-normal capitalize">
                              {submission.fb_platform}
                            </Badge>
                          )}
                        </div>

                        {(submission.fb_campaign_name || submission.fb_ad_name || submission.fb_form_name) ? (
                          <div className="rounded-md bg-muted/50 p-2 text-[11px] space-y-0.5">
                            {submission.fb_campaign_name && (
                              <div><span className="text-muted-foreground">Kampanija: </span>{submission.fb_campaign_name}</div>
                            )}
                            {submission.fb_ad_name && (
                              <div><span className="text-muted-foreground">Reklama: </span>{submission.fb_ad_name}</div>
                            )}
                            {submission.fb_form_name && (
                              <div><span className="text-muted-foreground">Forma: </span>{submission.fb_form_name}</div>
                            )}
                          </div>
                        ) : (
                          <p className="text-[11px] text-muted-foreground">
                            Reklamos duomenų nėra – paspauskite „Importuoti senesnius“ viršuje.
                          </p>
                        )}


                        <div className="text-sm text-muted-foreground space-y-1">
                          {submission.email && submission.email !== "nera@fb.com" && (
                            <div className="flex items-center gap-2 break-all">
                              <Mail className="h-3 w-3 shrink-0" />
                              {submission.email}
                            </div>
                          )}
                          <div className="flex items-center gap-2">
                            <Clock className="h-3 w-3 shrink-0" />
                            {formatDate(submission.created_at)}
                          </div>
                        </div>

                        <Select
                          value={submission.status}
                          onValueChange={(value) => handleStatusChange(submission.id, value)}
                        >
                          <SelectTrigger className="h-8 text-sm">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {statusConfig.map((s) => (
                              <SelectItem key={s.value} value={s.value}>
                                {s.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>

                        {leadComments.length > 0 && (
                          <div className="space-y-2 max-h-32 overflow-y-auto">
                            {leadComments.map((comment) => {
                              const { operator: opName, body } = parseOperatorTag(comment.comment);
                              return (
                                <div key={comment.id} className="bg-muted/50 rounded-md p-2">
                                  <p className="text-sm whitespace-pre-wrap break-words">{body}</p>
                                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                                    {opName && <OperatorBadge name={opName} />}
                                    <span className="text-[11px] text-muted-foreground">
                                      {formatShortDate(comment.created_at)}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        <div className="flex gap-2">
                          <Textarea
                            value={newComments[submission.id] || ""}
                            onChange={(e) =>
                              setNewComments((prev) => ({ ...prev, [submission.id]: e.target.value }))
                            }
                            placeholder="Komentaras..."
                            className="min-h-[36px] text-base"
                            rows={1}
                          />
                          <Button
                            size="sm"
                            className="shrink-0"
                            onClick={() => handleAddComment(submission.id)}
                            disabled={
                              submittingComment === submission.id ||
                              !(newComments[submission.id] || "").trim()
                            }
                          >
                            {submittingComment === submission.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Send className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {leads.length > visible.length && (
                <Button
                  variant="outline"
                  className="w-full h-8 text-xs"
                  onClick={() => setFbVisibleCount((c) => c + 20)}
                >
                  Rodyti daugiau ({leads.length - visible.length})
                </Button>
              )}
            </>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/30">
      <SEOHead
        title="Admin panelė | AUTOPASKOLOS.LT"
        description="Vidinė AUTOPASKOLOS.LT administravimo panelė klientų užklausoms valdyti."
        canonical="https://autopaskolos.lt/admin"
        noindex
      />
      {/* Header */}
      <header className="bg-card/80 backdrop-blur-lg border-b sticky top-0 z-10 shadow-sm">
        <div className="container mx-auto px-3 sm:px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-md">
                <LayoutDashboard className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-bold">Admin</h1>
                <p className="text-xs text-muted-foreground hidden sm:block">Autopaskolos valdymas</p>
              </div>
            </div>
            
            {/* Actions */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="default" size="sm" className="h-8 px-2.5 sm:px-3 shadow-sm">
                    <Plus className="h-4 w-4 sm:mr-1.5" />
                    <span className="hidden sm:inline">Naujas</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-[95vw] sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Pridėti naują klientą</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 pt-4 max-h-[70vh] overflow-y-auto">
                    <div>
                      <label className="text-sm font-medium">Vardas</label>
                      <Input
                        value={newSubmission.name}
                        onChange={(e) => setNewSubmission(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="Vardas Pavardė"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium">El. paštas *</label>
                      <Input
                        type="email"
                        value={newSubmission.email}
                        onChange={(e) => setNewSubmission(prev => ({ ...prev, email: e.target.value }))}
                        placeholder="email@example.com"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Telefonas *</label>
                      <Input
                        value={newSubmission.phone}
                        onChange={(e) => setNewSubmission(prev => ({ ...prev, phone: e.target.value }))}
                        placeholder="+37061234567"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Paskolos tipas</label>
                      <Select
                        value={newSubmission.loan_type}
                        onValueChange={(value) => setNewSubmission(prev => ({ ...prev, loan_type: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Pasirinkite tipą" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Įprasta paskola">Įprasta paskola</SelectItem>
                          <SelectItem value="Autopaskola">Autopaskola</SelectItem>
                          <SelectItem value="Vartojimo paskola">Vartojimo paskola</SelectItem>
                          <SelectItem value="Paskolų refinansavimas">Paskolų refinansavimas</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Suma (€)</label>
                      <Input
                        value={newSubmission.amount}
                        onChange={(e) => setNewSubmission(prev => ({ ...prev, amount: e.target.value }))}
                        placeholder="10000"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Laikotarpis</label>
                      <Input
                        value={newSubmission.loan_period}
                        onChange={(e) => setNewSubmission(prev => ({ ...prev, loan_period: e.target.value }))}
                        placeholder="36 mėn."
                      />
                    </div>
                    <Button 
                      onClick={handleAddSubmission} 
                      className="w-full"
                      disabled={addingSubmission}
                    >
                      {addingSubmission ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <Plus className="h-4 w-4 mr-2" />
                      )}
                      Pridėti
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
              
              {/* Add Column Dialog */}
              <Dialog open={addColumnDialogOpen} onOpenChange={setAddColumnDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="h-8 px-2.5 sm:px-3">
                    <Plus className="h-4 w-4 sm:mr-1.5" />
                    <span className="hidden sm:inline">Stulpelis</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-[95vw] sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Pridėti naują kolonėlę</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 pt-4">
                    <div>
                      <label className="text-sm font-medium">Pavadinimas</label>
                      <Input
                        value={newColumnName}
                        onChange={(e) => setNewColumnName(e.target.value)}
                        placeholder="Pvz.: Laukia dokumentų"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Spalva</label>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {AVAILABLE_COLORS.map((colorOption, idx) => (
                          <button
                            key={idx}
                            type="button"
                            className={`w-8 h-8 rounded-full ${colorOption.color} transition-all ${
                              newColumnColor.color === colorOption.color 
                                ? 'ring-2 ring-offset-2 ring-foreground' 
                                : 'hover:scale-110'
                            }`}
                            onClick={() => setNewColumnColor(colorOption)}
                          />
                        ))}
                      </div>
                    </div>
                    <Button onClick={handleAddColumn} className="w-full">
                      <Plus className="h-4 w-4 mr-2" />
                      Pridėti kolonėlę
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
              
              <Button 
                variant="outline" 
                size="sm" 
                className="h-8 w-8 p-0" 
                onClick={refreshAllData} 
                disabled={loading}
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>

              <Button
                variant="outline"
                size="sm"
                className="h-8 w-8 p-0"
                onClick={handleResetColumns}
                title="Atstatyti kolonėles"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
              
              <OperatorPicker />

              <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive" onClick={handleLogout}>
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content with Tabs */}
      <main className="mx-auto max-w-[1800px] px-3 sm:px-6 py-4 sm:py-6">
        {/* Birthday banner — only on 2026-07-03 */}
        {(() => {
          const now = new Date();
          const isBirthday = now.getFullYear() === 2026 && now.getMonth() === 6 && now.getDate() === 3;
          if (!isBirthday) return null;
          return (
            <div className="mb-4 rounded-xl border border-pink-300 bg-gradient-to-r from-pink-500 via-rose-500 to-orange-500 p-4 shadow-lg animate-pulse">
              <p className="text-center text-base sm:text-lg font-semibold text-white drop-shadow">
                ❤️🔥 Paulina, su artėjančiu gimtadieniu! Neleisk jokiam debilui užgesinti tavo vidinės ugnies 🔥❤️
              </p>
            </div>
          );
        })()}

        {/* My Day summary */}
        <details className="mb-4 rounded-xl border bg-card p-3">
          <summary className="cursor-pointer text-sm font-semibold min-h-8">Dienos suvestinė</summary>
          <div className="pt-3"><MyDaySummary /></div>
        </details>

        {/* Today's Reminders Banner */}
        <TodayReminders />

        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="w-full h-auto p-1 bg-card border rounded-xl flex justify-start overflow-x-auto gap-1">
            <TabsTrigger value="kanban" className="flex items-center justify-center gap-1.5 min-h-11 shrink-0 py-2 px-3 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all">
              <LayoutDashboard className="h-4 w-4" />
              <span className="text-xs font-medium whitespace-nowrap">Paraiškos</span>
            </TabsTrigger>
            <TabsTrigger value="todo" className="flex items-center justify-center gap-1.5 min-h-11 shrink-0 py-2 px-3 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all">
              <CheckSquare className="h-4 w-4" />
              <span className="text-xs font-medium whitespace-nowrap">Darbai</span>
            </TabsTrigger>
            <TabsTrigger value="automations" className="flex items-center justify-center gap-1.5 min-h-11 shrink-0 py-2 px-3 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all">
              <Zap className="h-4 w-4" />
              <span className="text-xs font-medium whitespace-nowrap">Auto</span>
            </TabsTrigger>

            <TabsTrigger value="calendar" className="flex items-center justify-center gap-1.5 min-h-11 shrink-0 py-2 px-3 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all">
              <Calendar className="h-4 w-4" />
              <span className="text-xs font-medium whitespace-nowrap">Kalendorius</span>
            </TabsTrigger>
            <TabsTrigger value="facebook" className="flex items-center justify-center gap-1.5 min-h-11 shrink-0 py-2 px-3 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all relative">
              <Facebook className="h-4 w-4" />
              <span className="text-xs font-medium whitespace-nowrap">Facebook</span>
              {facebookLeads.length > 0 && (
                <Badge variant="secondary" className="absolute -top-1 -right-1 h-4 min-w-4 px-1 text-[10px]">
                  {facebookLeads.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="trash" className="flex items-center justify-center gap-1.5 min-h-11 shrink-0 py-2 px-3 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all relative">
              <Archive className="h-4 w-4" />
              <span className="text-xs font-medium whitespace-nowrap">Šiukšliadėžė</span>
              {deletedSubmissions.length > 0 && (
                <Badge variant="destructive" className="absolute -top-1 -right-1 h-4 min-w-4 px-1 text-[10px]">
                  {deletedSubmissions.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="users" className="flex items-center justify-center gap-1.5 min-h-11 shrink-0 py-2 px-3 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all">
              <Users className="h-4 w-4" />
              <span className="text-xs font-medium whitespace-nowrap">Vartotojai</span>
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="kanban">
            <QuickAddClient
              statusConfig={statusConfig}
              currentUserId={currentUserId}
              onCreated={() => { void fetchSubmissions(); }}
            />
            {/* Charts Toggle & Quick Filters */}
            <div className="flex flex-col gap-3 mb-4 rounded-2xl border bg-card p-3 sm:p-4">
              <div className="flex items-center gap-2 flex-wrap order-2">
                <Button variant={showExtraFilters ? "default" : "outline"} size="sm" className="min-h-11" onClick={() => setShowExtraFilters(v => !v)} aria-expanded={showExtraFilters}>Filtrai ir įrankiai</Button>
                <Button variant="outline" size="sm" className="min-h-11" onClick={() => setShowBoard(v => !v)}>{showBoard ? "Klientų sąrašas" : "Stulpelių vaizdas"}</Button>
                <div className={`${showExtraFilters ? "flex" : "hidden"} w-full flex-wrap items-center gap-2 border-t pt-3`}>
                <QuickFilters 
                  activeFilter={quickFilter}
                  onFilterChange={setQuickFilter}
                  counts={quickFilterCounts}
                />
                <Button
                  variant={myDayOnly ? "default" : "outline"}
                  size="sm"
                  className="h-8 gap-1.5"
                  onClick={() => setMyDayOnly(v => !v)}
                  title="Rodyti tik mano korteles (su priminimu arba kur aš komentavau)"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Mano diena {operator ? `(${operator})` : ""}
                </Button>
                <Button
                  variant={stalePulseEnabled ? "default" : "outline"}
                  size="sm"
                  className="h-8 gap-1.5"
                  onClick={() => setStalePulseEnabled(v => !v)}
                  title={stalePulseEnabled ? "Išjungti mirksėjimo perspėjimą" : "Įjungti mirksėjimo perspėjimą"}
                >
                  {stalePulseEnabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  Mirksėjimas
                </Button>
                <Button
                  variant={quickFilter === "latest" ? "default" : "outline"}
                  size="sm"
                  className="h-8 gap-1.5"
                  onClick={() => setQuickFilter(quickFilter === "latest" ? null : "latest")}
                  title="Rodyti paskutines paraiškas nesvarbu kokio statuso"
                >
                  <Clock className="h-3.5 w-3.5" />
                  Naujausios
                </Button>
                <Select value={assignedFilter} onValueChange={setAssignedFilter}>
                  <SelectTrigger className="h-8 w-[150px]" title="Filtruoti pagal priskyrimą">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Visi darbuotojai</SelectItem>
                    <SelectItem value="Aivaras">Aivarui</SelectItem>
                    <SelectItem value="Paulina">Paulinai</SelectItem>
                    <SelectItem value="none">Nepriskirtos</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={tagFilter} onValueChange={setTagFilter}>
                  <SelectTrigger className="h-8 w-[150px]" title="Filtruoti pagal žymą">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Visos žymos</SelectItem>
                    {CARD_TAGS.map((t) => <SelectItem key={t.value} value={t.value}>{t.value}</SelectItem>)}
                  </SelectContent>
                </Select>
                <NewSubmissionNotifier onNew={() => fetchSubmissions()} />
                <CarMatchesBell
                  onOpenSubmission={(id) => {
                    const s = submissions.find((x) => x.id === id);
                    if (s) setSelectedSubmission(s);
                  }}
                />
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5"
                  onClick={toggleAllColumns}
                  title={areAllColumnsCollapsed() ? "Išskleisti visas kolonėles" : "Sutraukti visas kolonėles"}
                >
                  {areAllColumnsCollapsed() ? <PanelTopOpen className="h-3.5 w-3.5" /> : <PanelTopClose className="h-3.5 w-3.5" />}
                  <span className="hidden sm:inline">{areAllColumnsCollapsed() ? "Išskleisti visus" : "Sutraukti visus"}</span>
                </Button>
                </div>
              </div>
              
              {/* Search Bar */}
              <div className="relative w-full order-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  ref={searchInputRef}
                  placeholder="Ieškoti (paspauskite / arba Ctrl+K)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 pr-16 h-11 text-base bg-background shadow-sm"
                />
                {!searchQuery && (
                  <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 hidden sm:inline-flex items-center gap-0.5 rounded border bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
                    /
                  </kbd>
                )}
                {searchQuery && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6 p-0"
                    onClick={() => setSearchQuery("")}
                    title="Išvalyti (Esc)"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                )}
              </div>
            </div>
            
            

            
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : !showBoard && quickFilter !== "latest" ? (
              <AdminClientList<Submission>
                clients={statusConfig.flatMap(col => getSubmissionsByStatus(col.value)).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())}
                statuses={statusConfig}
                onOpen={setSelectedSubmission}
                commentCount={id => (comments[id] || []).length}
                reminderCount={id => getRemindersForSubmission(id).length}
                workState={client => clientWorkState(client, reminders, (comments[client.id] || []).map(c => c.created_at), operator)}
                operator={operator}
              />
            ) : quickFilter === "latest" ? (
              (() => {
                const latest = submissions
                  .filter(s => !isLegacyFacebookRecord(s))
                  .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                  .slice(0, latestLimit);
                return (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <p className="text-sm text-muted-foreground">
                        Paskutinės <span className="font-semibold text-foreground">{latest.length}</span> paraiškos (visi statusai)
                      </p>
                      <Select value={String(latestLimit)} onValueChange={(v) => setLatestLimit(Number(v))}>
                        <SelectTrigger className="h-8 w-[130px] text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="10">Paskutinės 10</SelectItem>
                          <SelectItem value="20">Paskutinės 20</SelectItem>
                          <SelectItem value="30">Paskutinės 30</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {latest.length === 0 ? (
                      <div className="text-center py-16 text-muted-foreground">
                        <Clock className="h-8 w-8 mx-auto mb-2 opacity-40" />
                        <p className="text-sm">Paraiškų dar nėra</p>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {latest.map((s) => {
                          const col = statusConfig.find(c => c.value === s.status);
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => setSelectedSubmission(s)}
                              className="w-full flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5 text-left shadow-sm hover:bg-accent/50 active:scale-[0.99] transition"
                            >
                              <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${col?.color ?? "bg-muted"}`} title={col?.label ?? s.status} />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-sm break-words whitespace-normal">{s.name || "Nežinomas"}</span>
                                  <span className="text-[10px] text-muted-foreground shrink-0">{col?.label ?? s.status}</span>
                                </div>
                                <div className="text-xs text-muted-foreground break-words">
                                  {s.phone}{s.email ? ` · ${s.email}` : ""}{s.amount ? ` · ${s.amount} €` : ""}
                                </div>
                              </div>
                              <span className="text-xs text-muted-foreground shrink-0">{formatShortDate(s.created_at)}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()
            ) : (
              (() => {
                const columnsWithData = statusConfig.map(colConfig => ({
                  colConfig,
                  statusSubmissions: getSubmissionsByStatus(colConfig.value),
                }));
                const isSearching = searchQuery.trim().length > 0;
                const visibleColumns = isSearching
                  ? columnsWithData.filter(c => c.statusSubmissions.length > 0)
                  : columnsWithData;
                const totalResults = columnsWithData.reduce((acc, c) => acc + c.statusSubmissions.length, 0);

                return (
                  <>
                    {isSearching && (
                      <div className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
                        <span>
                          Rasta <span className="font-semibold text-foreground">{totalResults}</span> paraiška(-ų) {visibleColumns.length > 0 && `${visibleColumns.length} kolonėlėje(-se)`}
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 px-2 text-xs"
                          onClick={() => setSearchQuery("")}
                        >
                          Išvalyti
                        </Button>
                      </div>
                    )}
                    {isSearching && totalResults === 0 ? (
                      <div className="text-center py-16 text-muted-foreground">
                        <Search className="h-8 w-8 mx-auto mb-2 opacity-40" />
                        <p className="text-sm">Nieko nerasta pagal „{searchQuery}"</p>
                      </div>
                    ) : (
                      <>
                      {/* Mobile quick jump bar */}
                      <div className="lg:hidden -mx-1 px-1 mb-3 flex gap-1.5 overflow-x-auto scrollbar-hide">
                        {visibleColumns.map(({ colConfig, statusSubmissions }) => (
                          <button
                            key={colConfig.value}
                            type="button"
                            onClick={() => jumpToColumn(colConfig.value)}
                            className="shrink-0 flex items-center gap-1.5 rounded-full border bg-card px-4 py-2.5 text-sm font-medium shadow-sm active:scale-95 transition-transform lg:px-3 lg:py-1.5 lg:text-xs"
                          >
                            <span className={`w-2 h-2 rounded-full ${colConfig.color}`} />
                            <span className="whitespace-nowrap">{colConfig.label}</span>
                            <span className="text-muted-foreground">{statusSubmissions.length}</span>
                          </button>
                        ))}
                        {(() => {
                          const allCollapsed = visibleColumns.every(c => collapsedColumns[c.colConfig.value]);
                          return (
                            <button
                              type="button"
                              onClick={() => {
                                const next: Record<string, boolean> = { ...collapsedColumns };
                                visibleColumns.forEach(c => { next[c.colConfig.value] = !allCollapsed; });
                                setCollapsedColumns(next);
                                try { localStorage.setItem("admin_collapsed_columns", JSON.stringify(next)); } catch { /* ignore */ }
                              }}
                              className="shrink-0 rounded-full border bg-muted px-3 py-1.5 text-xs font-medium shadow-sm active:scale-95 transition-transform"
                            >
                              {allCollapsed ? "Išskleisti visus" : "Suskleisti visus"}
                            </button>
                          );
                        })()}
                      </div>

                      <div className="flex items-start gap-3 overflow-x-auto snap-x snap-mandatory scrollbar-hide pb-4 -mx-1 px-1 lg:snap-none">
                        {visibleColumns.map(({ colConfig, statusSubmissions }) => {
                          const isDropTarget = dragOverColumn === colConfig.value;
                          const isCollapsed = !!collapsedColumns[colConfig.value] && !isSearching;
                          const listExpanded = !!expandedLists[colConfig.value];
                          const visibleCards = isMobile && !listExpanded
                            ? statusSubmissions.slice(0, MOBILE_PAGE_SIZE)
                            : statusSubmissions;
                          return (
                <div 
                  key={colConfig.value} 
                  id={`kanban-col-${colConfig.value}`}
                  className={`group flex-shrink-0 w-[86vw] max-w-[360px] snap-start snap-always lg:w-80 lg:max-w-none bg-card/50 rounded-xl border transition-all duration-200 scroll-mt-20 ${
                    isDropTarget ? 'ring-2 ring-primary ring-offset-2 bg-primary/5 scale-[1.02]' : 'hover:bg-card/80'
                  }`}
                  onDragOver={(e) => handleDragOver(e, colConfig.value)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, colConfig.value)}
                >

                  {/* Column Header */}
                  <div className="p-3 border-b">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <Popover>
                          <PopoverTrigger asChild>
                            <button
                              type="button"
                              title="Keisti spalvą"
                              className={`w-3 h-3 rounded-full ${colConfig.color} ring-2 ring-offset-1 ring-offset-background ${colConfig.borderColor.replace('border-', 'ring-')}/30 hover:scale-125 transition-transform cursor-pointer`}
                            />
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-2" align="start">
                            <div className="grid grid-cols-5 gap-1.5">
                              {AVAILABLE_COLORS.map((c, i) => (
                                <button
                                  key={i}
                                  type="button"
                                  onClick={() => handleChangeColumnColor(colConfig.value, c)}
                                  className={`w-6 h-6 rounded-full ${c.color} hover:scale-110 transition-transform ${
                                    colConfig.color === c.color ? 'ring-2 ring-foreground ring-offset-1' : ''
                                  }`}
                                />
                              ))}
                            </div>
                          </PopoverContent>
                        </Popover>
                        {editingColumn === colConfig.value ? (
                          <div className="flex items-center gap-1 flex-1 min-w-0">
                            <Input
                              autoFocus
                              value={editingColumnLabel}
                              onChange={(e) => setEditingColumnLabel(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleRenameColumn(colConfig.value);
                                if (e.key === "Escape") { setEditingColumn(null); setEditingColumnLabel(""); }
                              }}
                              className="h-7 text-sm px-2"
                            />
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0 text-green-600 hover:text-green-700"
                              onClick={() => handleRenameColumn(colConfig.value)}
                            >
                              <CheckIcon className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0 text-muted-foreground"
                              onClick={() => { setEditingColumn(null); setEditingColumnLabel(""); }}
                            >
                              <X className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => toggleColumnCollapse(colConfig.value)}
                            onDoubleClick={() => { setEditingColumn(colConfig.value); setEditingColumnLabel(colConfig.label); }}
                            className="flex items-center gap-1.5 font-semibold text-sm min-w-0 text-left hover:text-primary transition-colors"
                            title="Spustelėkite sutraukti/išskleisti, dukart – pervadinti"
                          >
                            <ChevronRight
                              className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${isCollapsed ? '' : 'rotate-90'}`}
                            />
                            <span className="whitespace-nowrap text-[13px] tracking-tight">{colConfig.label}</span>
                          </button>
                        )}

                      </div>
                      {editingColumn !== colConfig.value && (
                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 lg:h-6 lg:w-6 p-0 text-muted-foreground hover:text-primary lg:opacity-0 lg:group-hover:opacity-100 transition-opacity disabled:opacity-0"
                            onClick={() => handleMoveColumn(colConfig.value, -1)}
                            disabled={statusConfig.findIndex(s => s.value === colConfig.value) === 0}
                            title="Perkelti į kairę"
                          >
                            <ChevronLeft className="h-4 w-4 lg:h-3.5 lg:w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 lg:h-6 lg:w-6 p-0 text-muted-foreground hover:text-primary lg:opacity-0 lg:group-hover:opacity-100 transition-opacity disabled:opacity-0"
                            onClick={() => handleMoveColumn(colConfig.value, 1)}
                            disabled={statusConfig.findIndex(s => s.value === colConfig.value) === statusConfig.length - 1}
                            title="Perkelti į dešinę"
                          >
                            <ChevronRight className="h-4 w-4 lg:h-3.5 lg:w-3.5" />
                          </Button>
                          <Badge variant="outline" className="text-xs font-bold border-0 bg-muted">
                            {statusSubmissions.length}
                          </Badge>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 lg:h-6 lg:w-6 p-0 text-muted-foreground hover:text-primary lg:opacity-0 lg:group-hover:opacity-100 transition-opacity"
                            onClick={() => exportContactsToExcel(statusSubmissions, colConfig.label, `kontaktai-${colConfig.value}-${new Date().toISOString().slice(0,10)}.xlsx`)}
                            title="Atsisiųsti šios kortelės kontaktus"
                          >
                            <Download className="h-3.5 w-3.5 lg:h-3 lg:w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 lg:h-6 lg:w-6 p-0 text-muted-foreground hover:text-primary lg:opacity-0 lg:group-hover:opacity-100 transition-opacity"
                            onClick={() => { setEditingColumn(colConfig.value); setEditingColumnLabel(colConfig.label); }}
                            title="Pervadinti kortelę"
                          >
                            <Pencil className="h-3.5 w-3.5 lg:h-3 lg:w-3" />
                          </Button>
                          {statusConfig.length > 1 && (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 lg:h-6 lg:w-6 p-0 text-muted-foreground hover:text-destructive lg:opacity-0 lg:group-hover:opacity-100 transition-opacity"
                                  title="Ištrinti kolonėlę"
                                >
                                  <X className="h-3.5 w-3.5 lg:h-3 lg:w-3" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Ar tikrai ištrinti kolonėlę „{colConfig.label}“?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    {statusSubmissions.length > 0
                                      ? `Šioje kolonėlėje yra ${statusSubmissions.length} įrašų – jie bus perkelti į pirmąją kolonėlę. Paraiškos nebus ištrintos.`
                                      : "Kolonėlė bus pašalinta. Paraiškos nebus ištrintos."}
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Atšaukti</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleDeleteColumn(colConfig.value)}
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                  >
                                    Ištrinti kolonėlę
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          )}
                        </div>
                      )}

                    </div>
                  </div>


                  {/* Column Cards */}
                  <div className={`p-2 space-y-2 lg:max-h-[calc(100vh-240px)] overflow-y-auto ${isCollapsed ? 'hidden' : ''}`}>
                    {statusSubmissions.length === 0 ? (
                      <div className={`text-center py-6 lg:py-10 text-muted-foreground text-sm border-2 border-dashed rounded-xl mx-1 ${
                        isDropTarget ? 'border-primary bg-primary/5' : 'border-muted-foreground/20'
                      }`}>
                        {isDropTarget ? '✓ Paleiskite čia' : 'Nėra paraiškų'}
                      </div>
                    ) : (
                      visibleCards.map(submission => {

                        const submissionReminders = getRemindersForSubmission(submission.id);
                        const hasReminder = submissionReminders.length > 0;
                        const submissionComments = comments[submission.id] || [];
                        const commentCount = submissionComments.length;
                        const ageMinutes = (Date.now() - new Date(submission.created_at).getTime()) / 60000;
                        const lastCommentMs = commentCount > 0
                          ? Math.max(...submissionComments.map(c => new Date(c.created_at).getTime()))
                          : null;
                        const hoursSinceLastComment = lastCommentMs ? (Date.now() - lastCommentMs) / 3600000 : Infinity;
                        const hoursSinceCreated = (Date.now() - new Date(submission.created_at).getTime()) / 3600000;
                        const isSnoozed = snoozeMap[submission.id] && Date.now() < snoozeMap[submission.id];
                        const slaWarn = submission.status === 'new' && commentCount === 0 && ageMinutes > 15;
                        const staleWarn = stalePulseEnabled && !isSnoozed && !INACTIVE_STATUSES.has(submission.status) && commentCount === 0 && hoursSinceCreated >= 24;
                        
                        return (
                          <Card 
                            key={submission.id} 
                            className={`cursor-grab hover:shadow-md transition-all duration-200 bg-card group ${
                              staleWarn ? 'border-2 border-amber-500/60' : 'border-0'
                            } shadow-sm ${
                              draggedSubmission === submission.id 
                                ? 'opacity-50 scale-95 rotate-1 shadow-lg' 
                                : 'hover:-translate-y-0.5 hover:shadow-md'
                            } ${
                              slaWarn 
                                ? 'ring-2 ring-red-500/70 bg-red-50/40 dark:bg-red-950/20 animate-pulse' 
                                : staleWarn 
                                  ? 'bg-amber-50/60 dark:bg-amber-950/30 animate-stale-pulse' 
                                  : hasReminder 
                                    ? 'ring-1 ring-amber-400/50 bg-amber-50/30 dark:bg-amber-950/20' 
                                    : ''
                            }`}
                            draggable
                            onDragStart={(e) => handleDragStart(e, submission.id)}
                            onDragEnd={handleDragEnd}
                            onClick={() => setSelectedSubmission(submission)}
                          >
                            <CardContent className="p-3 space-y-2">
                              {slaWarn && (
                                <div className="flex items-center gap-1.5 text-[10px] font-semibold text-red-700 dark:text-red-300 bg-red-100 dark:bg-red-950/50 rounded px-2 py-0.5 -mx-1 -mt-1 mb-1">
                                  <Flame className="h-3 w-3" />
                                  SLA: {Math.round(ageMinutes)} min be atsakymo
                                </div>
                              )}
                              {staleWarn && !slaWarn && (
                                <div className="flex items-center gap-1.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/50 rounded px-2 py-0.5 -mx-1 -mt-1 mb-1">
                                  <Clock className="h-3 w-3" />
                                  <span className="flex-1">24h be komentaro</span>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-5 px-1.5 text-[10px] text-amber-800 dark:text-amber-300 hover:bg-amber-200 dark:hover:bg-amber-900"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      snoozeSubmission(submission.id);
                                    }}
                                    title="Snausti 24 val."
                                  >
                                    <Moon className="h-3 w-3 mr-1" />
                                    Snausti
                                  </Button>
                                </div>
                              )}
                              {/* Header with name and source */}
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <GripVertical className="h-3.5 w-3.5 text-muted-foreground/20 group-hover:text-muted-foreground/50 transition-colors shrink-0 cursor-grab" />
                                  <span className="font-semibold text-sm break-words whitespace-normal">
                                    {submission.name || "Nežinomas"}
                                  </span>
                                </div>
                                <Badge 
                                  variant="outline" 
                                  className={`text-[9px] px-1.5 py-0 h-4 shrink-0 font-bold ${
                                    submission.source === "autokopers" || brandOf(submission) === "autokopers"
                                      ? "bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-950 dark:text-purple-300 dark:border-purple-800" 
                                      : "bg-primary/10 text-primary border-primary/20"
                                  }`}
                                >
                                  {isFacebookRecord(submission)
                                    ? brandOf(submission) === "autokopers" ? "FB · AK" : "FB · AP"
                                    : submission.source === "autokopers" ? "AK" : "AP"}
                                </Badge>
                              </div>
                              {((submission.tags && submission.tags.length > 0) || submission.next_action) && (
                                <div className="mt-1 space-y-1">
                                  {submission.tags && submission.tags.length > 0 && (
                                    <div className="flex flex-wrap gap-1">
                                      {submission.tags.map((t) => (
                                        <span key={t} className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${tagCls(t)}`}>{t}</span>
                                      ))}
                                    </div>
                                  )}
                                  {submission.next_action && (
                                    <div className="text-xs text-primary font-medium break-words">➜ {submission.next_action}</div>
                                  )}
                                </div>
                              )}
                              
                              {/* Phone with quick actions */}
                              <div className="flex items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-9 px-2 text-sm font-medium text-primary hover:bg-primary/10 -ml-2 lg:h-7 lg:text-xs"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    window.location.href = `tel:${submission.phone}`;
                                  }}
                                >
                                  <Phone className="h-3.5 w-3.5 mr-1.5" />
                                  {submission.phone}
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 lg:h-7 lg:w-7 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigator.clipboard.writeText(submission.phone);
                                    toast({ title: "Nukopijuota!", description: submission.phone });
                                  }}
                                >
                                  <Copy className="h-3 w-3" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 lg:h-7 lg:w-7 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity"
                                  title="Dalintis kliento info ir statusu"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void shareSubmission(submission);
                                  }}
                                >
                                  <Share2 className="h-3 w-3" />
                                </Button>
                              </div>

                              {/* Amount badge */}
                              {submission.amount && (
                                <div className="flex items-center gap-1.5">
                                  <Badge variant="secondary" className="text-xs font-medium">
                                    <Euro className="h-3 w-3 mr-1" />
                                    {submission.amount}€
                                  </Badge>
                                  {submission.loan_type && (
                                    <span className="text-[10px] text-muted-foreground break-words">
                                      {submission.loan_type}
                                    </span>
                                  )}
                                </div>
                              )}

                              {/* Reminder indicator */}
                              {hasReminder && (
                                <div className="flex items-center gap-1.5 text-xs bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 rounded-md px-2 py-1.5 border border-amber-200 dark:border-amber-800">
                                  <Bell className="h-3.5 w-3.5" />
                                  <span className="font-medium">
                                    {submissionReminders[0].call_date} {submissionReminders[0].call_time}
                                  </span>
                                </div>
                              )}

                              {/* Footer with date and indicators */}
                              <div className="flex items-center justify-between pt-2 border-t border-border/50">
                                <span className="text-[10px] text-muted-foreground">
                                  {formatShortDate(submission.created_at)}
                                </span>
                                <div className="flex items-center gap-2">
                                  {submissionReminders.length > 1 && (
                                    <div className="flex items-center gap-0.5 text-[10px] text-amber-600">
                                      <Bell className="h-3 w-3" />
                                      <span className="font-medium">{submissionReminders.length}</span>
                                    </div>
                                  )}
                                  {commentCount > 0 && (
                                    <div className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
                                      <MessageSquare className="h-3 w-3" />
                                      <span className="font-medium">{commentCount}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })
                    )}
                    {isMobile && !listExpanded && statusSubmissions.length > MOBILE_PAGE_SIZE && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full h-9"
                        onClick={() => setExpandedLists(p => ({ ...p, [colConfig.value]: true }))}
                      >
                        Rodyti dar {statusSubmissions.length - MOBILE_PAGE_SIZE}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
                      </div>
                      </>
                    )}
                  </>

                );
              })()
            )}
          </TabsContent>
          
          {/* Facebook Leads Tab – du prekės ženklai */}
          <TabsContent value="facebook">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground">
                  Rodomi tik Meta Lead Ads įrašai su tikru Facebook identifikatoriumi ({facebookLeads.length}).
                </p>
                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto" data-testid="facebook-admin-actions">
                  <MetaConnectPanel />
                  <MetaHealthPanel onImportComplete={() => fetchSubmissions()} />
                  <Button variant="outline" size="sm" onClick={() => navigate("/meta-review")}>
                    Meta peržiūros demo
                  </Button>
                </div>
              </div>



              <div className="grid gap-2 sm:grid-cols-4">
                <div className="relative sm:col-span-1">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={leadSearch}
                    onChange={(e) => setLeadSearch(e.target.value)}
                    placeholder="Vardas, telefonas, kampanija..."
                    className="pl-8 h-9 text-base"
                  />
                </div>
                <Select value={leadCampaignFilter} onValueChange={setLeadCampaignFilter}>
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue placeholder="Kampanija" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Visos kampanijos</SelectItem>
                    {availableCampaigns.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={leadSourceFilter} onValueChange={setLeadSourceFilter}>
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue placeholder="Šaltinis" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Visi šaltiniai</SelectItem>
                    {availableSources.map((src) => (
                      <SelectItem key={src} value={src}>
                        {getSourceLabel({ source: src })}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={leadStatusFilter} onValueChange={setLeadStatusFilter}>
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue placeholder="Statusas" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Visi statusai</SelectItem>
                    {statusConfig.map((s) => (
                      <SelectItem key={s.value} value={s.value}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  size="sm"
                  variant={fbView === "cards" ? "default" : "outline"}
                  className="h-8 text-xs"
                  onClick={() => setFbViewPersisted("cards")}
                >
                  Kortelės
                </Button>
                <Button
                  size="sm"
                  variant={fbView === "list" ? "default" : "outline"}
                  className="h-8 text-xs"
                  onClick={() => setFbViewPersisted("list")}
                >
                  Sąrašas
                </Button>

                <Select value={leadSort} onValueChange={(v) => setLeadSort(v as typeof leadSort)}>
                  <SelectTrigger className="h-8 w-[170px] text-xs">
                    <SelectValue placeholder="Rūšiavimas" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">Naujausi pirmi</SelectItem>
                    <SelectItem value="old">Seniausi pirmi</SelectItem>
                    <SelectItem value="amount">Didžiausia suma</SelectItem>
                    <SelectItem value="name">Pagal vardą (A–Ž)</SelectItem>
                  </SelectContent>
                </Select>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs text-destructive hover:text-destructive"
                      disabled={facebookLeads.length === 0 || fbBulkDeleting}
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1" />
                      Ištrinti visus ({facebookLeads.length})
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Ar tikrai ištrinti visus Facebook lead'us?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Visi {facebookLeads.length} Facebook lead'ai bus perkelti į šiukšliadėžę (nepriklausomai nuo filtrų).
                        Juos galėsite atkurti šiukšliadėžės skirtuke; automatiškai išnyksta po 3 mėnesių.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Atšaukti</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => handleBulkDelete(facebookLeads.map((s) => s.id))}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        Perkelti visus į šiukšliadėžę
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { value: "all", label: `Visi (${facebookLeads.length})` },
                  { value: "autokopers", label: `Auto Kopers LT (${kopersLeadCards.length})` },
                  { value: "autopaskolos", label: `Autopaskolos.lt (${autopaskolosLeadCards.length})` },
                ].map((b) => (
                  <Button
                    key={b.value}
                    size="sm"
                    variant={fbBrandTab === b.value ? "default" : "outline"}
                    className="h-8 text-xs"
                    onClick={() => setFbBrandTab(b.value)}
                  >
                    {b.label}
                  </Button>
                ))}
              </div>

              <div className="mt-2">
                {fbView === "cards"
                  ? renderLeadKanban(leadCards)
                  : renderClientColumn(
                      fbBrandTab === "autokopers"
                        ? "Auto Kopers LT"
                        : fbBrandTab === "autopaskolos"
                        ? "Autopaskolos.lt"
                        : "Visi Facebook lead'ai",
                      leadCards,
                      "bg-blue-500",
                      "border-blue-200 dark:border-blue-900"
                    )}
              </div>

            </div>
          </TabsContent>


          {/* Trash Tab */}
          <TabsContent value="trash">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  Paraiškos automatiškai ištrinamos po 3 mėnesių
                </p>
              </div>
              
              {deletedSubmissions.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Archive className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Šiukšliadėžė tuščia</p>
                </div>
              ) : (
                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {deletedSubmissions.map(submission => (
                    <Card key={submission.id} className="bg-muted/30">
                      <CardContent className="p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="font-medium">{submission.name || "Nežinomas"}</span>
                          <Badge variant="outline" className="text-xs">
                            {submission.source === "autokopers" ? "AK" : "AP"}
                          </Badge>
                        </div>
                        
                        <div className="text-sm text-muted-foreground space-y-1">
                          <div className="flex items-center gap-2">
                            <Phone className="h-3 w-3" />
                            {submission.phone}
                          </div>
                          <div className="flex items-center gap-2">
                            <Mail className="h-3 w-3" />
                            {submission.email}
                          </div>
                        </div>
                        
                        {submission.deleted_at && (
                          <p className="text-xs text-muted-foreground">
                            Ištrinta: {formatDate(submission.deleted_at)}
                          </p>
                        )}
                        
                        <div className="flex gap-2 pt-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1"
                            onClick={() => handleRestoreSubmission(submission.id)}
                          >
                            <RotateCcw className="h-4 w-4 mr-1" />
                            Atkurti
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button size="sm" variant="destructive">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Ištrinti visam laikui?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Ši paraiška ir visi jos komentarai bus ištrinti negrįžtamai.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Atšaukti</AlertDialogCancel>
                                <AlertDialogAction 
                                  onClick={() => handlePermanentDelete(submission.id)}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  Ištrinti
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="todo">
            <TodoList />
          </TabsContent>


          <TabsContent value="automations">
            <AdminAutomations
              submissions={submissions}
              reminders={reminders}
              currentUserId={currentUserId}
              onRefresh={refreshAllData}
            />
          </TabsContent>
          
          <TabsContent value="calendar">
            <CallCalendar 
              submissions={submissions.map(s => ({ 
                id: s.id, 
                name: s.name, 
                email: s.email, 
                phone: s.phone 
              }))} 
              currentUserId={currentUserId} 
            />
          </TabsContent>


          
          <TabsContent value="users">
            <div className="mb-4">
              <AdminStats submissions={submissions} reminders={reminders} />
            </div>
            <div className="mb-4 p-4 border rounded-lg bg-card">
              <h3 className="font-semibold mb-1">Duomenų eksportas</h3>
              <p className="text-sm text-muted-foreground mb-3">Atsisiųsti visas užklausas Excel formatu (be komentarų).</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => exportContactsToExcel(submissions, "Kontaktai", `kontaktai-${new Date().toISOString().slice(0,10)}.xlsx`, "contacts")}
                >
                  <Download className="h-4 w-4" />
                  Tik kontaktai
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => exportContactsToExcel(submissions, "Visi duomenys", `uzklausos-${new Date().toISOString().slice(0,10)}.xlsx`, "full")}
                >
                  <Download className="h-4 w-4" />
                  Viskas be komentarų
                </Button>
              </div>
            </div>
            <div className="mb-4">
              <AdminCharts submissions={submissions} />
            </div>
            <ClientTools statusConfig={statusConfig} />
            <OperatorTimeStats />
            <div className="mt-4">
              <OperatorStats />
            </div>
            <UserManagement />
          </TabsContent>

        </Tabs>
      </main>

      <CommandPalette
        submissions={submissions as any}
        onOpenSubmission={(s) => setSelectedSubmission(s as any)}
        onSwitchTab={setActiveTab}
        statusLabelFor={(status) => statusConfig.find((c) => c.value === status)?.label || status}
      />



      {/* Detail Sheet */}
      <Sheet
        open={!!selectedSubmission}
        onOpenChange={(open) => {
          if (open) return;
          setEditingAmount(false);
          setAmountDraft("");
          setSavingAmount(false);
          setSelectedSubmission(null);
        }}
      >
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto px-4 sm:px-6 pb-[max(24px,env(safe-area-inset-bottom))]">
          {selectedSubmission && (
            <>
              <SheetHeader className="pb-4 border-b">
                <SheetTitle className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <User className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <span className="block">{selectedSubmission.name || "Nežinomas klientas"}</span>
                    <span className="text-sm font-normal text-muted-foreground">
                      {selectedSubmission.source === "autokopers" ? "Autokopers" : "Autopaskolos"}
                    </span>
                  </div>
                </SheetTitle>
              </SheetHeader>

              <div className="mt-6 space-y-6">
                <div className="space-y-6 pt-2">
                {/* Duplicate warning */}
                {(() => {
                  // Placeholder contacts (imported leads without a real phone/email)
                  // must never make different people look like the same client.
                  const realPhone = (v?: string | null) => {
                    const d = (v || "").replace(/[^\d]/g, "");
                    return d.length >= 8 ? d.slice(-8) : null;
                  };
                  const realEmail = (v?: string | null) => {
                    const e = (v || "").trim().toLowerCase();
                    if (!e || !e.includes("@")) return null;
                    if (/(no-email|nera@|noreply|no-reply|example\.com)/.test(e)) return null;
                    return e;
                  };
                  const phoneKey = realPhone(selectedSubmission.phone);
                  const emailKey = realEmail(selectedSubmission.email);
                  const dupes = (phoneKey || emailKey)
                    ? submissions.filter(s =>
                        s.id !== selectedSubmission.id &&
                        ((phoneKey && realPhone(s.phone) === phoneKey) ||
                         (emailKey && realEmail(s.email) === emailKey))
                      )
                    : [];
                  if (dupes.length === 0) return null;
                  return (
                    <div className="rounded-lg border border-red-300 bg-red-50 dark:bg-red-950/30 p-3">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-red-700 dark:text-red-300">
                            ⚠️ Šis klientas jau yra sistemoje ({dupes.length})
                          </p>
                          <div className="mt-1 space-y-1">
                            {dupes.slice(0, 3).map(d => (
                              <button
                                key={d.id}
                                onClick={() => setSelectedSubmission(d)}
                                className="block text-left text-xs text-red-700 dark:text-red-300 hover:underline truncate w-full"
                              >
                                • {formatShortDate(d.created_at)} — {statusConfig.find(c => c.value === d.status)?.label || d.status}
                                {d.name ? ` — ${d.name}` : ""}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
                {/* Status */}
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Statusas</label>
                  <Select
                    value={selectedSubmission.status}
                    onValueChange={(value) => handleStatusChange(selectedSubmission.id, value)}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {statusConfig.map(s => (
                        <SelectItem key={s.value} value={s.value}>
                          <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${s.color}`} />
                            {s.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {/* Contact Info */}
                <div className="space-y-3">
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
                    Kontaktai
                  </h4>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 px-3 text-primary hover:bg-primary/10"
                        onClick={() => {
                          const now = new Date();
                          const hh = String(now.getHours()).padStart(2, "0");
                          const mm = String(now.getMinutes()).padStart(2, "0");
                          handleAddComment(selectedSubmission.id, `📞 Paskambinta ${hh}:${mm}`);
                          window.location.href = `tel:${selectedSubmission.phone}`;
                        }}
                        title="Skambinti ir automatiškai užfiksuoti komentare"
                      >
                        <Phone className="h-4 w-4 mr-2" />
                        {selectedSubmission.phone}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10"
                        onClick={() => {
                          navigator.clipboard.writeText(selectedSubmission.phone);
                          toast({ title: "Nukopijuota!", description: selectedSubmission.phone });
                        }}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 px-3 text-primary hover:bg-primary/10"
                        onClick={() => window.location.href = `mailto:${selectedSubmission.email}`}
                      >
                        <Mail className="h-4 w-4 mr-2" />
                        {selectedSubmission.email}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-muted-foreground hover:text-primary hover:bg-primary/10"
                        onClick={() => {
                          navigator.clipboard.writeText(selectedSubmission.email);
                          toast({ title: "Nukopijuota!", description: selectedSubmission.email });
                        }}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
                {/* Loan Info */}
                <div className="space-y-3">
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
                    Paskolos informacija
                  </h4>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="text-muted-foreground">Tipas:</span>
                      <p className="font-medium">{selectedSubmission.loan_type || "Nenurodyta"}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Suma:</span>
                      {editingAmount ? (
                        <div className="flex items-center gap-1 mt-1">
                          <Input
                            autoFocus
                            inputMode="numeric"
                            className="h-8 text-base"
                            value={amountDraft}
                            onChange={(e) => setAmountDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") { e.preventDefault(); handleAmountSave(selectedSubmission.id); }
                              if (e.key === "Escape") setEditingAmount(false);
                            }}
                          />
                          <Button
                            size="sm"
                            className="h-8 px-2"
                            disabled={savingAmount}
                            onClick={() => handleAmountSave(selectedSubmission.id)}
                          >
                            {savingAmount ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                          </Button>
                          <Button size="sm" variant="ghost" className="h-8 px-2" onClick={() => setEditingAmount(false)}>
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="flex items-center gap-1 font-medium hover:underline"
                          onClick={() => {
                            setAmountDraft(selectedSubmission.amount || "");
                            setEditingAmount(true);
                          }}
                        >
                          {selectedSubmission.amount || "Nenurodyta"}€
                          <Pencil className="h-3 w-3 text-muted-foreground" />
                        </button>
                      )}
                    </div>

                    <div>
                      <span className="text-muted-foreground">Laikotarpis:</span>
                      <p className="font-medium">{selectedSubmission.loan_period || "Nenurodyta"}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Šaltinis:</span>
                      <p className="font-medium">
                        {selectedSubmission.source === "autokopers" ? "Autokopers" : "Autopaskolos"}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="space-y-2 rounded-lg border p-3">
                  <Button variant="outline" className="w-full h-10" onClick={() => handleNoAnswer(selectedSubmission)}>
                    📵 Neatsiliepė – priminti rytoj
                  </Button>
                  <div className="flex flex-wrap gap-1.5">
                    {CARD_TAGS.map((t) => {
                      const on = (selectedSubmission.tags || []).includes(t.value);
                      return (
                        <button
                          key={t.value}
                          type="button"
                          className={`text-xs font-semibold px-2 py-1 rounded border transition-opacity ${tagCls(t.value)} ${on ? "ring-2 ring-primary" : "opacity-50 hover:opacity-100"}`}
                          onClick={() => {
                            const cur = selectedSubmission.tags || [];
                            updateSubmissionFields(selectedSubmission.id, { tags: on ? cur.filter((x) => x !== t.value) : [...cur, t.value] });
                          }}
                        >
                          {on ? "✓ " : ""}{t.value}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      className="h-9 text-base"
                      placeholder="Kitas veiksmas, pvz. Paskambinti penktadienį"
                      value={nextActionDraft}
                      onChange={(e) => setNextActionDraft(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") updateSubmissionFields(selectedSubmission.id, { next_action: nextActionDraft.trim() || null }).then((ok) => ok && toast({ title: "Išsaugota" })); }}
                    />
                    <Button size="sm" className="h-9" onClick={() => updateSubmissionFields(selectedSubmission.id, { next_action: nextActionDraft.trim() || null }).then((ok) => ok && toast({ title: "Išsaugota" }))}>
                      Išsaugoti
                    </Button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 rounded-lg border p-3 text-sm">
                  <span className="text-muted-foreground">Perduota:</span>
                  {(["Aivaras", "Paulina"] as const).map((op) => (
                    <Button
                      key={op}
                      size="sm"
                      variant={selectedSubmission.assigned_to === op ? "default" : "outline"}
                      className="h-7"
                      onClick={async () => {
                        const id = selectedSubmission.id;
                        const next = selectedSubmission.assigned_to === op ? null : op;
                        const { error } = await supabase.from("contact_submissions").update({ assigned_to: next }).eq("id", id);
                        if (error) { toast({ title: "Nepavyko priskirti", variant: "destructive" }); return; }
                        setSubmissions((prev) => prev.map((x) => (x.id === id ? { ...x, assigned_to: next } : x)));
                        setSelectedSubmission((prev) => (prev && prev.id === id ? { ...prev, assigned_to: next } : prev));
                        toast({ title: next ? `Perduota: ${next}` : "Priskyrimas nuimtas" });
                      }}
                    >
                      {op}
                    </Button>
                  ))}
                  <div className="flex w-full flex-wrap gap-2 border-t pt-2">
                    {(["Aivaras", "Paulina"] as const).filter((op) => op !== operator).map((op) => (
                      <Button key={op} variant="outline" size="sm" disabled={handingOff || !currentUserId || !operator}
                        className="h-auto min-h-9 whitespace-normal text-left"
                        onClick={() => handleHandoff(selectedSubmission, op)}>
                        {handingOff ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Share2 className="mr-2 h-4 w-4" />}
                        Perduoti perskambinti: {op}
                      </Button>
                    ))}
                  </div>
                </div>
                {/* Dates */}
                <div className="space-y-2 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    Sukurta: {formatDate(selectedSubmission.created_at)}
                  </div>
                </div>
                {/* Reminders for this submission */}
                {getRemindersForSubmission(selectedSubmission.id).length > 0 && (
                  <div className="space-y-3">
                    <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                      <Bell className="h-4 w-4" />
                      Priminimai ({getRemindersForSubmission(selectedSubmission.id).length})
                    </h4>
                    <div className="space-y-2">
                      {getRemindersForSubmission(selectedSubmission.id).map(reminder => (
                        <div key={reminder.id} className="flex items-center gap-2 p-2 rounded-lg bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-900">
                          <Clock className="h-4 w-4 text-orange-600" />
                          <span className="text-sm font-medium text-orange-700 dark:text-orange-300">
                            {reminder.call_date} {reminder.call_time}
                          </span>
                          {reminder.notes && (
                            <span className="text-xs text-muted-foreground truncate flex-1">
                              - {reminder.notes}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {/* Schedule Call Button */}
                <div>
                  <Button 
                    variant="outline" 
                    className="w-full" 
                    onClick={() => setReminderDialogOpen(true)}
                  >
                    <Bell className="h-4 w-4 mr-2" />
                    Suplanuoti skambutį
                  </Button>
                </div>
                </div>
                <div className="space-y-6 pt-2">
                {/* Quick Reply Templates */}
                <div className="space-y-3">
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                    <Zap className="h-3.5 w-3.5" />
                    Greiti šablonai
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: "📞 Neatsiliepė", text: "Neatsiliepė" },
                      { label: "🔄 Perskambins pats", text: "Perskambins pats" },
                      { label: "📄 Laukiu dokumentų", text: "Laukiu dokumentų" },
                      { label: "✅ Ruošiame pasiūlymą", text: "Ruošiame pasiūlymą" },
                      { label: "❌ Neaktualu", text: "Neaktualu" },
                      { label: "🤔 Galvoja", text: "Klientas galvoja / svarsto" },
                      { label: "🏦 Nusiųsta Bigbank paraiška", text: "Paraiška nusiųsta į Bigbank" },
                      { label: "🏦 Nusiųsta Inbank paraiška", text: "Paraiška nusiųsta į Inbank" },
                    ].map((tpl) => (
                      <Button
                        key={tpl.label}
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs justify-start"
                        onClick={() => handleAddComment(selectedSubmission.id, tpl.text)}
                      >
                        {tpl.label}
                      </Button>
                    ))}
                  </div>
                </div>
                {/* Comments */}
                <div className="space-y-3">
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                    <MessageSquare className="h-4 w-4" />
                    Komentarai ({comments[selectedSubmission.id]?.length || 0})
                  </h4>

                  <div className="space-y-2">
                    {comments[selectedSubmission.id]?.map((comment) => {
                      const { operator: opName, body } = parseOperatorTag(comment.comment);
                      return (
                      <div key={comment.id} className="bg-muted/50 rounded-lg p-3 group">
                        <div className="flex justify-between items-start gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm whitespace-pre-wrap break-words">{body}</p>
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                              {opName ? (
                                <OperatorBadge name={opName} />
                              ) : (
                                <span className="text-xs font-medium text-primary">
                                  {comment.user_display_name || comment.user_email || "Nežinomas"}
                                </span>
                              )}
                              <span className="text-xs text-muted-foreground">
                                • {formatDate(comment.created_at)}
                              </span>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="opacity-0 group-hover:opacity-100 transition-opacity h-8 w-8 p-0 shrink-0"
                            onClick={() => handleDeleteComment(comment.id, selectedSubmission.id)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                      );
                    })}
                  </div>

                  <div className="flex gap-2">
                    <Textarea
                      placeholder="Rašyti komentarą... (Enter išsaugoti)"
                      value={newComments[selectedSubmission.id] || ""}
                      onChange={(e) => handleCommentChange(selectedSubmission.id, e.target.value)}
                      onKeyDown={(e) => handleCommentKeyDown(e, selectedSubmission.id)}
                      className="min-h-[60px]"
                    />
                    <Button
                      onClick={() => handleAddComment(selectedSubmission.id)}
                      disabled={!newComments[selectedSubmission.id]?.trim() || submittingComment === selectedSubmission.id}
                      className="shrink-0"
                    >
                      {submittingComment === selectedSubmission.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
                </div>
                <div className="space-y-6 pt-2">
                {/* Quick Message Buttons */}
                <div className="space-y-3">
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">
                    Greitas pranešimas
                  </h4>
                  <div className="grid grid-cols-3 gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.location.href = getSmsLink(selectedSubmission.phone)}
                    >
                      <MessageCircle className="h-4 w-4 mr-1.5" />
                      SMS
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="bg-green-50 hover:bg-green-100 border-green-200 text-green-700 dark:bg-green-950/30 dark:border-green-800 dark:text-green-300"
                      onClick={() => {
                        const cleanPhone = selectedSubmission.phone.replace(/[^\d]/g, "");
                        const text = encodeURIComponent(`Sveiki, susisiekiame dėl Jūsų užklausos AUTOPASKOLOS.LT`);
                        window.open(`https://wa.me/${cleanPhone}?text=${text}`, "_blank");
                      }}
                      title="Atidaryti WhatsApp"
                    >
                      <MessageCircle className="h-4 w-4 mr-1.5" />
                      WhatsApp
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.location.href = getMailtoLink(selectedSubmission.email)}
                    >
                      <Mail className="h-4 w-4 mr-1.5" />
                      Email
                    </Button>
                  </div>
                </div>
                {/* Send email to client directly from the card */}
                <div className="space-y-3">
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" />
                    Siųsti el. laišką klientui
                  </h4>
                  <Select value={emailBrand} onValueChange={setEmailBrand} disabled={sendingEmail !== null}>
                    <SelectTrigger className="w-full sm:w-64" aria-label="Laiško siuntėjas">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="autopaskolos">AutoPaskolos.lt</SelectItem>
                      <SelectItem value="autokopers">AutoKopers.lt</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[
                      { key: "follow_up", label: "📧 Nepavyko susisiekti" },
                      { key: "documents", label: "📄 Prašymas dokumentų" },
                      { key: "offer_ready", label: "🎉 Pasiūlymas paruoštas" },
                    ].map((tpl) => (
                      <Button
                        key={tpl.key}
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs justify-start"
                        disabled={sendingEmail !== null}
                        onClick={async () => {
                          setSendingEmail(tpl.key);
                          try {
                            const { data, error } = await supabase.functions.invoke("send-client-email", {
                              body: { submission_id: selectedSubmission.id, template: tpl.key, brand: emailBrand },
                            });
                            if (error || !data?.ok) throw new Error(data?.error || error?.message || "klaida");
                            toast({ title: "Laiškas išsiųstas", description: `Klientui ${selectedSubmission.email}` });
                            const { data: fresh } = await supabase
                              .from("submission_comments")
                              .select("*")
                              .eq("submission_id", selectedSubmission.id)
                              .order("created_at", { ascending: true });
                            if (fresh) setComments((prev) => ({ ...prev, [selectedSubmission.id]: fresh }));
                          } catch (e) {
                            toast({ title: "Nepavyko išsiųsti", description: String(e), variant: "destructive" });
                          } finally {
                            setSendingEmail(null);
                          }
                        }}
                      >
                        {sendingEmail === tpl.key ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : null}
                        {tpl.label}
                      </Button>
                    ))}
                  </div>
                </div>
                </div>
                <div className="space-y-6 pt-2">
                <CarWishes submissionId={selectedSubmission.id} />
                </div>
              </div>
                {/* Delete */}
                <div className="pt-4 border-t">
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive" className="w-full">
                        <Trash2 className="h-4 w-4 mr-2" />
                        Ištrinti užklausą
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Ištrinti užklausą?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Ši užklausa ir visi jos komentarai bus ištrinti negrįžtamai.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Atšaukti</AlertDialogCancel>
                        <AlertDialogAction 
                          onClick={() => handleDeleteSubmission(selectedSubmission.id)}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          Ištrinti
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {completionQueue[0] && (
        <CompletionAmountDialog
          key={completionQueue[0].id}
          lead={completionQueue[0]}
          count={completionQueue.length}
          saving={approvingCompletion}
          onCancel={() => setCompletionQueue([])}
          onApprove={handleApproveCompletion}
        />
      )}

      {/* AI Chat */}
      <AdminAIChat context={`Iš viso užklausų: ${submissions.length}, Naujų: ${submissions.filter(s => s.status === 'new').length}, Susisiekta: ${submissions.filter(s => s.status === 'contacted').length}, Užbaigta: ${submissions.filter(s => s.status === 'completed').length}, Priminimų: ${reminders.length}`} />

      {/* Add Reminder Dialog for selected submission */}
      {selectedSubmission && (
        <AddReminderDialog
          open={reminderDialogOpen}
          onOpenChange={setReminderDialogOpen}
          submissionId={selectedSubmission.id}
          submissionName={selectedSubmission.name}
          currentUserId={currentUserId}
        />
      )}
    </div>
  );
}