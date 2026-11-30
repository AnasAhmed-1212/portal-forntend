import { createElement } from "react";
import { Link, NavLink, useMatch } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import logo from "../../assets/header-logo.webp";
import mark from "../../assets/new-favicon.png";

const SidebarNavigationItem = ({ to, match, label, icon, end }) => {
  const isActive = Boolean(useMatch({ path: match || to, end: Boolean(end) }));
  const { isMobile, setOpenMobile } = useSidebar();

  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={isActive} tooltip={label}
        className="h-10 gap-3 px-3 text-[13px] text-sidebar-foreground/70 hover:text-sidebar-foreground data-[active=true]:bg-sidebar-accent data-[active=true]:text-white data-[active=true]:shadow-[inset_2px_0_0_var(--color-chart-2)]">
        <NavLink to={to} end={end} onClick={() => isMobile && setOpenMobile(false)}>
          {createElement(icon)}
          <span>{label}</span>
        </NavLink>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
};

const DashboardSidebar = ({ panelLabel, navigation }) => {
  const { setOpenMobile } = useSidebar();
  const groups = Object.groupBy(navigation, (item) => item.group || "Workspace");
  return (
    <Sidebar collapsible="icon" className="border-sidebar-border">
      <SidebarHeader className="p-4 group-data-[collapsible=icon]:px-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild tooltip="FilerEdge overview"
              className="h-[4.1rem] justify-center rounded-xl bg-white px-4 hover:bg-white group-data-[collapsible=icon]:p-1!">
              <Link to={navigation[0].to} onClick={() => setOpenMobile(false)}>
                <img src={logo} alt="FilerEdge" className="h-11 max-w-full object-contain group-data-[collapsible=icon]:hidden" />
                <img src={mark} alt="FilerEdge" className="hidden size-6 object-contain group-data-[collapsible=icon]:block" />
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="gap-3 px-2 group-data-[collapsible=icon]:px-0">
        {Object.entries(groups).map(([label, items]) => (
          <SidebarGroup key={label} className="py-1">
            <SidebarGroupLabel className="px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-sidebar-foreground/45">{label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1">{items.map((item) => <SidebarNavigationItem key={item.to} {...item} />)}</SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="px-5 pb-5 group-data-[collapsible=icon]:hidden">
        <div className="flex items-center gap-2 border-t border-sidebar-border pt-4 text-xs text-sidebar-foreground/60">
          <span className="size-2 rounded-full bg-chart-2" aria-hidden /> {panelLabel}
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
};

export default DashboardSidebar;
