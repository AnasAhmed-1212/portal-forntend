import { useState } from "react";
import axios from "axios";
import { Navigate, useNavigate } from "react-router-dom";
import { ArrowRight, CircleAlert, CircleCheck, Eye, EyeOff, FileCheck2, FileText, LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import { API_BASE_URL } from "../lib/api";
import { useAuth } from "../context/authContext.jsx";
import logo from "../assets/header-logo.webp";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const workflow = [
  { title: "Draft", icon: FileText, color: "bg-white/10 text-slate-200" },
  { title: "FBR validation", icon: FileCheck2, color: "bg-blue-400/20 text-blue-200" },
  { title: "Published", icon: CircleCheck, color: "bg-emerald-400/15 text-emerald-200" },
];

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const dashboard = (role) => role === "admin" ? "/admin-dashboard" : "/seller-dashboard";

  if (user) return <Navigate to={dashboard(user.role)} replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const { data } = await axios.post(`${API_BASE_URL}/api/auth/login`, { email, password });
      if (data.success) {
        localStorage.setItem("token", data.token);
        login(data.user);
        navigate(dashboard(data.user.role), { replace: true });
      } else {
        setError(data.error || data.message || "Sign-in failed. Please try again.");
      }
    } catch (requestError) {
      const response = requestError.response;
      const serverMessage = response?.data?.error || response?.data?.message;
      setError(typeof serverMessage === "string" && serverMessage.trim() ? serverMessage : response
        ? "Sign-in failed. Please try again shortly."
        : "Unable to connect to the server. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-svh bg-background lg:grid-cols-[minmax(0,1fr)_minmax(29rem,0.95fr)]">
      <section className="relative isolate hidden min-h-full items-center overflow-hidden bg-sidebar px-12 text-white lg:flex xl:px-[12%]">
        <div className="portal-grid absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_60%_55%,black,transparent_78%)]" />
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_80%_70%,#284ca387,transparent_65%)]" />
        <div className="mx-auto w-full max-w-xl py-16">
          <div className="mb-7 h-1 w-12 rounded-full bg-chart-2" />
          <h1 className="max-w-lg text-[clamp(2.7rem,5vw,4.4rem)] font-semibold leading-[1.02] tracking-[-0.055em]">Digital invoicing for FBR</h1>
          <p className="mt-5 max-w-sm text-[15px] leading-7 text-slate-300">Create sales invoices, check them with FBR, and track publication in one workspace.</p>
          <div aria-label="Invoice workflow" className="mt-12 grid gap-2.5">
            {workflow.map(({ title, icon: Icon, color }) => (
              <div key={title} className="flex max-w-sm items-center gap-3 rounded-xl border border-white/12 bg-white/7 px-4 py-3 text-sm font-medium">
                <span className={`grid size-8 place-items-center rounded-lg ${color}`}><Icon className="size-4" /></span>
                {title}
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[27rem]">
          <img src={logo} alt="FilerEdge" className="mx-auto mb-7 h-17 w-auto object-contain sm:mb-9" />
          <Card className="gap-0 rounded-2xl py-0 shadow-[0_12px_38px_-24px_#20375755]">
            <CardHeader className="px-6 pb-6 pt-7 sm:px-8 sm:pt-8">
              <CardTitle role="heading" aria-level={1} className="text-2xl tracking-tight">Sign in</CardTitle>
              <CardDescription>Use your FilerEdge account to access the portal.</CardDescription>
            </CardHeader>
            <CardContent className="px-6 pb-7 sm:px-8 sm:pb-8">
              {error && <Alert variant="destructive" className="mb-5"><CircleAlert /><AlertDescription>{error}</AlertDescription></Alert>}
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="email">Email address</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input id="email" type="email" value={email} placeholder="name@company.com" autoComplete="email"
                      className="h-11 pl-9" onChange={(event) => setEmail(event.target.value)} required />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input id="password" type={showPassword ? "text" : "password"} value={password}
                      placeholder="Enter your password" autoComplete="current-password" className="h-11 pl-9 pr-10"
                      onChange={(event) => setPassword(event.target.value)} required />
                    <Button type="button" variant="ghost" size="icon-sm" aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 text-muted-foreground" onClick={() => setShowPassword((visible) => !visible)}>
                      {showPassword ? <EyeOff /> : <Eye />}
                    </Button>
                  </div>
                </div>
                <Button type="submit" size="lg" disabled={submitting} className="h-11 w-full justify-between px-4">
                  {submitting ? "Signing in…" : "Sign in"}{submitting ? <LoaderCircle className="animate-spin" /> : <ArrowRight />}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </section>
    </main>
  );
}
