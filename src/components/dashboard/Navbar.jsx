import { ChevronDown, ChevronRight, LogOut } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../context/authContext";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const Navbar = () => {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [, workspace, section] = pathname.split("/");
  const labels = { buyer: "Buyers", items: "Items", invoice: "Invoices", seller: "Sellers",
    users: "Users", petroleum: "Petroleum invoices", sandbox: "FBR Sandbox" };

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((part) => part[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "NA";

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center border-b bg-card/95 px-4 backdrop-blur-md lg:px-7">
      <SidebarTrigger className="-ml-1 mr-2" />
      <Separator orientation="vertical" className="mr-3 hidden h-4 sm:block" />

      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
        <Link to={`/${workspace}`} className="hidden text-muted-foreground hover:text-foreground sm:block">Workspace</Link>
        <ChevronRight aria-hidden className="hidden size-3.5 text-muted-foreground/55 sm:block" />
        <span className="truncate font-medium" aria-current="page">{labels[section] || "Overview"}</span>
      </nav>

      <div className="ml-auto flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-10 gap-2 px-1.5 sm:px-2" aria-label="Open account menu">
              <Avatar size="sm">
                <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">{initials}</AvatarFallback>
              </Avatar>
              <span className="hidden min-w-0 text-left sm:block">
                <span className="block max-w-36 truncate text-xs font-semibold leading-4">{user?.name || "User"}</span>
                <span className="block text-[10px] leading-3 text-muted-foreground">{user?.role === "admin" ? "Administrator" : "Seller workspace"}</span>
              </span>
              <ChevronDown className="hidden size-3.5 text-muted-foreground sm:block" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel className="space-y-1 px-2 py-2">
              <p className="text-sm font-medium text-foreground">{user?.name || "User"}</p>
              <p className="truncate text-xs font-normal text-muted-foreground">{user?.email || "No email available"}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={logout} className="py-2">
              <LogOut />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};

export default Navbar;
