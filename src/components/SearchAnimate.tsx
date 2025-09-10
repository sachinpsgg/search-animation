import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Search,
    Settings,
    Loader2,
    Link as LinkIcon,
    Copy as CopyIcon,
    SquareArrowOutUpRight,
    User2,
    FileText,
    MessageSquare,
    ListChecks,
    Folder,
    Paperclip,
    MessageCircle,
    List
} from "lucide-react";
import {Tabs, TabsContent, TabsList} from "./ui/tabs.tsx";
import {Popover, PopoverContent, PopoverTrigger} from "./ui/popover.tsx";
import {Switch} from "./ui/switch.tsx";


interface ItemBase {
    id: string;
    title: string;
    subtitle?: string;
}

type Kind = "files" | "people" | "chats" | "lists";

interface PeopleItem extends ItemBase {
    type: "people";
    avatar?: string;
    status?: "online" | "away" | "offline";
}
interface FileItem extends ItemBase {
    type: "files";
    icon?: string;
}
interface ChatItem extends ItemBase {
    type: "chats";
    icon?: string;
}
interface ListItem extends ItemBase {
    type: "lists";
    icon?: string;
}

type Item = PeopleItem | FileItem | ChatItem | ListItem;

const categoryMeta: Record<Kind, { label: string; icon: React.ReactNode }> = {
    files: {
        label: "Files",
        icon: <Paperclip className="h-4 w-4" />,
    },
    people: {
        label: "People",
        icon: <User2 className="h-4 w-4" />,
    },
    chats: {
        label: "Chats",
        icon: <MessageCircle className="h-4 w-4" />,
    },
    lists: {
        label: "Lists",
        icon:<List className="h-4 w-4"  />
    },
} as const;

export default function SearchAnimate() {
    const [query, setQuery] = useState("");
    const [data, setData] = useState<Item[]>([]);
    const [dataLoading, setDataLoading] = useState(true);
    const [searching, setSearching] = useState(false);
    const containerRef = useRef<HTMLDivElement | null>(null);
    const inputRef = useRef<HTMLInputElement | null>(null);

    const [enabled, setEnabled] = useState<Record<Kind, boolean>>({
        files: true,
        people: true,
        chats: false,
        lists: false,
    });

    useEffect(() => {
        fetch("/search-data.json")
            .then((r) => r.json())
            .then((json: Item[]) => setData(json))
            .catch(() => setData([]))
            .finally(() => setDataLoading(false));
    }, []);

    useEffect(() => {
        const onEsc = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                if (query) setQuery("");
                inputRef.current?.blur();
            }
        };
        window.addEventListener("keydown", onEsc);
        return () => window.removeEventListener("keydown", onEsc);
    }, [query]);

    useEffect(() => {
        if (!query) {
            setSearching(false);
            return;
        }
        setSearching(true);
        const t = setTimeout(() => setSearching(false), 350);
        return () => clearTimeout(t);
    }, [query]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        const match = (t: string) => t.toLowerCase().includes(q);
        const res = data.filter((i) => (q ? match(i.title) || match(i.subtitle || "") : true));
        const by: Record<Kind, Item[]> = { files: [], people: [], chats: [], lists: [] };
        for (const item of res) by[item.type].push(item as any);
        return { all: res, by };
    }, [data, query]);

    const counts = useMemo(() => {
        return {
            all: filtered.all.length,
            files: filtered.by.files.length,
            people: filtered.by.people.length,
            chats: filtered.by.chats.length,
            lists: filtered.by.lists.length,
        };
    }, [filtered]);

    const activeTabs = (Object.keys(enabled) as Kind[]).filter((k) => enabled[k]);

    const [tab, setTab] = useState<string>("all");
    useEffect(() => {
        if (tab !== "all" && !enabled[tab as Kind]) setTab("all");
    }, [enabled, tab]);

    const clearAll = () => {
        setQuery("");
        setTab("all");
        inputRef.current?.focus();
    };

    const open = !!query;

    return (
        <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 flex items-start justify-center p-6 sm:p-12">
            <div ref={containerRef} className="w-full max-w-3xl">
                <div className="relative">
                    <div className="group flex items-center gap-3 rounded-full bg-white/90 border border-gray-200 shadow-[0_1px_0_rgba(0,0,0,0.02),0_10px_25px_rgba(0,0,0,0.06)] px-5 py-3.5 backdrop-blur-sm">
                        {dataLoading || searching ? (
                            <Loader2 className="h-5 w-5 text-gray-500 animate-spin" />
                        ) : (
                            <Search className="h-5 w-5 text-gray-500" />
                        )}
                        <input
                            ref={inputRef}
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Searching is easier"
                            className="flex-1 bg-transparent outline-none text-gray-950 placeholder:text-gray-400 text-md font-semibold"
                        />
                        {query ? (
                            <button onClick={clearAll} className="text-sm text-gray-500 hover:text-gray-700">Clear</button>
                        ) : (
                            <div className="hidden sm:flex items-center gap-2">
                                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 text-gray-600 text-xs font-medium">S</span>
                                <span className="text-sm text-gray-500">quick access</span>
                            </div>
                        )}
                    </div>

                    <AnimatePresence>
                        {open && (
                            <motion.div
                                key="sheet"
                                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                                animate={{ opacity: 1, y: 10, scale: 1 }}
                                exit={{ opacity: 0, y: 0, scale: 0.98 }}
                                transition={{ duration: 0.18, ease: "easeOut" }}
                                className="absolute left-0 right-0 mt-3 rounded-2xl bg-white border border-gray-200 shadow-[0_10px_30px_rgba(0,0,0,0.12)] overflow-hidden"
                            >
                                <div className="px-4 py-2">
                                    <Tabs value={tab} onValueChange={setTab}>
                                        <TabsList className="bg-transparent p-0 h-auto justify-between rounded w-full border-b border-gray-500">
                                            <div className="flex items-center gap-2">
                                                <TabPill value={counts.all} label={`All`}  active={tab === "all"} onClick={() => setTab("all")} />
                                                {activeTabs.map((k) => (
                                                    <TabPill
                                                        key={k}
                                                        value={counts[k] as number}
                                                        label={`${categoryMeta[k].label}`}
                                                        icon={categoryMeta[k].icon}
                                                        active={tab === k}
                                                        onClick={() => setTab(k)}
                                                    />
                                                ))}
                                            </div>
                                            <Popover>
                                                <PopoverTrigger asChild>
                                                    <button aria-label="Settings" className="p-2 rounded-md hover:bg-gray-100 text-gray-600">
                                                        <Settings className="h-5 w-5" />
                                                    </button>
                                                </PopoverTrigger>
                                                <PopoverContent align="end" className="w-56">
                                                    <div className="space-y-2">
                                                        {(["files","people","chats","lists"] as Kind[]).map((k) => (
                                                            <div key={k} className="flex items-center justify-between py-1.5">
                                                                <div className="flex items-center gap-2 text-sm">
                                                                    <span className={`${enabled[k]?'text-gray-950 font-semibold':'text-gray-500 opacity-50'}`}>{categoryMeta[k].icon}</span>
                                                                    <span className={`${enabled[k]?'text-gray-950 font-semibold':'text-gray-500 opacity-50'}`}>{categoryMeta[k].label}</span>
                                                                </div>
                                                                <Switch
                                                                    checked={enabled[k]}
                                                                    onCheckedChange={(v) => setEnabled((p) => ({ ...p, [k]: !!v }))}
                                                                />
                                                            </div>
                                                        ))}
                                                    </div>
                                                </PopoverContent>
                                            </Popover>
                                        </TabsList>

                                        <TabsContent value="all">
                                            <ResultsList items={filtered.all} query={query} loading={dataLoading || searching} />
                                        </TabsContent>
                                        {activeTabs.map((k) => (
                                            <TabsContent key={k} value={k}>
                                                <ResultsList items={filtered.by[k]} query={query} loading={dataLoading || searching} />
                                            </TabsContent>
                                        ))}
                                    </Tabs>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
}

function TabPill({
                     value,
                     label,
                     icon,
                     active,
                     onClick,
                 }: {
    value: number;
    label: string;
    icon?: React.ReactNode;
    active?: boolean;
    onClick?: () => void;
}) {
    return (
        <button
            onClick={onClick}
            data-active={active}
            className="inline-flex items-center gap-2  px-3 py-1.5  data-[active=true]:bg-transparent  data-[active=true]:border-b-2 data-[active=true]:border-gray-900"
        >
            {icon}
            <span className="data-[active=true]:text-gray-950 data-[active=true]:font-semibold">{label}</span>
            <span className="rounded-md px-1 py-0 bg-gray-200 text-sm">{value}</span>
        </button>
    );
}

function ResultsList({ items, query, loading }: { items: Item[]; query: string; loading?: boolean }) {
    if (!query) {
        return <div className="p-4 pb-5 text-sm text-gray-500">Start typing to search…</div>;
    }

    if (loading) {
        return <SkeletonList />;
    }

    if (items.length === 0) {
        return <div className="p-6 text-sm text-gray-500">No results</div>;
    }

    return (
        <ul className="py-2">
            {items.map((item) => (
                <li key={item.id} className="group flex items-center gap-3 px-3 py-2.5 hover:bg-gray-50 rounded-lg">
                    <ItemIcon item={item} />
                    <div className="min-w-0">
                        <div className="text-sm font-medium text-gray-900 truncate">{highlight(item.title, query)}</div>
                        {item.subtitle && (
                            <div className="text-xs text-gray-500 truncate">{item.subtitle}</div>
                        )}
                    </div>
                    <div className="ml-auto flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <IconButton title="Copy link" onClick={() => copyToClipboard(window.location.href)}>
                            <CopyIcon className="h-4 w-4" />
                        </IconButton>
                        <IconButton title="Get link">
                            <LinkIcon className="h-4 w-4" />
                        </IconButton>
                        <IconButton title="Open in new tab">
                            <SquareArrowOutUpRight className="h-4 w-4" />
                        </IconButton>
                    </div>
                </li>
            ))}
        </ul>
    );
}

function ItemIcon({ item }: { item: Item }) {
    if (item.type === "people") {
        return (
            <div className="relative">
                <img
                    src={(item as PeopleItem).avatar}
                    alt={item.title}
                    className="h-8 w-8 rounded-full object-cover"
                />
                <span
                    className={
                        "absolute -right-0 -bottom-0 h-2.5 w-2.5 rounded-full border-2 border-white " +
                        statusColor((item as PeopleItem).status)
                    }
                />
            </div>
        );
    }
    if (item.type === "files") {
        const t = item.title.toLowerCase();
        const Icon = t.includes("folder") ? Folder : FileText;
        return (
            <div className="h-8 w-8 rounded-md bg-gray-100 text-gray-600 flex items-center justify-center">
                <Icon className="h-4 w-4" />
            </div>
        );
    }
    if (item.type === "chats") {
        return (
            <div className="h-8 w-8 rounded-md bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <MessageSquare className="h-4 w-4" />
            </div>
        );
    }
    return (
        <div className="h-8 w-8 rounded-md bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <ListChecks className="h-4 w-4" />
        </div>
    );
}

function statusColor(status?: PeopleItem["status"]) {
    switch (status) {
        case "online":
            return "bg-emerald-500";
        case "away":
            return "bg-yellow-400";
        default:
            return "bg-red-500";
    }
}

function highlight(text: string, query: string) {
    if (!query) return text;
    const q = query.toLowerCase();
    const idx = text.toLowerCase().indexOf(q);
    if (idx === -1) return text;
    const before = text.slice(0, idx);
    const match = text.slice(idx, idx + q.length);
    const after = text.slice(idx + q.length);
    return (
        <span>
      {before}
            <mark className="bg-yellow-200/60 text-gray-900 rounded px-0.5">{match}</mark>
            {after}
    </span>
    );
}

function SkeletonList() {
    return (
        <ul className="py-2">
            {Array.from({ length: 6 }).map((_, i) => (
                <li key={i} className="flex items-center gap-3 px-3 py-3">
                    <div className="h-8 w-8 rounded-md bg-gray-200 animate-pulse" />
                    <div className="flex-1 space-y-2">
                        <div className="h-3 w-1/3 rounded bg-gray-200 animate-pulse" />
                        <div className="h-2 w-1/5 rounded bg-gray-200 animate-pulse" />
                    </div>
                </li>
            ))}
        </ul>
    );
}

function IconButton({ title, onClick, children }: { title: string; onClick?: () => void; children: React.ReactNode }) {
    return (
        <button
            title={title}
            onClick={onClick}
            className="p-1.5 rounded-md hover:bg-gray-100 text-gray-600"
            aria-label={title}
        >
            {children}
        </button>
    );
}

function copyToClipboard(text: string) {
    if (navigator.clipboard) navigator.clipboard.writeText(text);
}
