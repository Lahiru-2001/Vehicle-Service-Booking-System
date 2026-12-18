
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  CarFront,
  Check,
  CircleHelp,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Shield,
  ShieldCheck,
  UserRoundPlus,
  Wrench,
  AlertCircle,
} from "lucide-react";

import api from "../../api/client";
import brandPanelImage from "../../assets/images/1-image.jpg";

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    (!error?.response
      ? "Unable to connect to the server. Check that your backend is running."
      : "Sign in failed. Please check your details and try again.")
  );
}

function BrandLogo() {
  return (
    <Link
      to="/"
      aria-label="AutoCare home"
      className="inline-flex w-fit items-center gap-3 rounded-full bg-white px-4 py-3 pr-7 shadow-lg transition hover:shadow-xl"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#102338] text-[#ff6b1a]">
        <Wrench size={22} strokeWidth={2.5} />
      </span>

      <span className="flex flex-col">
        <span className="text-[19px] font-extrabold leading-tight tracking-tight text-[#102338]">
          Auto<span className="text-[#ff6b1a]">Care</span>
        </span>

        <span className="mt-1 text-[8px] font-bold uppercase tracking-[0.2em] text-slate-500">
          Service &amp; Repair
        </span>
      </span>
    </Link>
  );
}

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setNotice("");

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      setError("Please enter your email address and password.");
      return;
    }

    setLoading(true);

    try {
      const response = await api.post("/auth/login", {
        email: normalizedEmail,
        password,
        rememberDevice,
      });

      const payload = response?.data || {};

      const user =
        payload.user ||
        payload.data?.user ||
        null;

      const token =
        payload.token ||
        payload.accessToken ||
        payload.data?.token;

      if (payload.success === false || !user) {
        throw new Error(
          payload.message || "Login failed. Please try again."
        );
      }

      
      if (token) {
        localStorage.setItem("autocare_token", token);
      }

      localStorage.setItem(
        "autocare_user",
        JSON.stringify(user)
      );

      const role = String(
        user.role || user.userType || ""
      ).toLowerCase();

      let defaultPath = "";

      if (role === "admin") {
        defaultPath = "/admin/dashboard";
      } else if (role === "customer") {
        defaultPath = "/customer/dashboard";
      } else {
        throw new Error(
          "Your account role is not recognized."
        );
      }

      
      const requestedPath = location.state?.from?.pathname;

      const allowedRequestedPath =
        role === "admin"
          ? requestedPath?.startsWith("/admin/")
          : requestedPath?.startsWith("/customer/");

      const destination =
        allowedRequestedPath ? requestedPath : defaultPath;

      setNotice("Login successful. Redirecting...");

      window.setTimeout(() => {
        navigate(destination, { replace: true });
      }, 400);

    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const showNotice = (message) => {
    setError("");
    setNotice(message);
  };

  return (
    <main className="min-h-screen bg-white font-sans text-slate-900">

      <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[41.7%_58.3%]">

        <aside
          className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-[#091e30] px-8 py-10 text-white lg:flex xl:px-12"
          style={{
            backgroundImage: `
              linear-gradient(
                115deg,
                rgba(5, 20, 34, 0.92),
                rgba(7, 28, 46, 0.86)
              ),
              url("${brandPanelImage}")
            `,
            backgroundPosition: "center",
            backgroundSize: "cover",
            backgroundRepeat: "no-repeat",
          }}
        >
          {/* Decorative background effects */}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_25%,rgba(255,107,26,0.12),transparent_35%)]" />

          <div className="pointer-events-none absolute inset-0 opacity-[0.06] [background-image:linear-gradient(rgba(255,255,255,0.5)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.5)_1px,transparent_1px)] [background-size:45px_45px]" />

          {/* Logo */}
          <div className="relative z-10">
            <BrandLogo />
          </div>

          {/* Main branding content */}
          <div className="relative z-10 my-auto max-w-xl py-16">

            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-orange-400/20 bg-orange-400/10 px-3 py-2 text-[10px] font-extrabold tracking-[0.13em] text-orange-300">
              <span className="h-2 w-2 rounded-full bg-[#ff6b1a]" />
              YOUR JOURNEY, OUR PRIORITY
            </div>

            <h1 className="text-4xl font-extrabold leading-[1.2] tracking-tight xl:text-5xl">

              <span className="block !text-white">
                Engineered poise.
              </span>

              <span className="mt-1 block !text-[#ff6b1a]">
                Zero-downtime
              </span>

              <span className="block !text-white">
                maintenance.
              </span>

            </h1>

            <p className="mt-6 max-w-lg text-sm leading-8 text-slate-300 xl:text-base">
              Join over 5,000+ personal and enterprise vehicle
              owners experiencing real-time bay telemetry,
              transparent service estimates, and instant
              certified bookings.
            </p>

            {/* Benefits */}
            <div className="mt-9 grid grid-cols-3 gap-3">

              <div className="rounded-xl border border-white/10 bg-white/[0.05] p-3 backdrop-blur-sm">
                <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500/10 text-orange-400">
                  <CarFront size={19} />
                </span>

                <p className="text-xs font-bold text-white">
                  Live telemetry
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.05] p-3 backdrop-blur-sm">
                <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
                  <ShieldCheck size={19} />
                </span>

                <p className="text-xs font-bold text-white">
                  Secure access
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.05] p-3 backdrop-blur-sm">
                <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-sky-500/10 text-sky-400">
                  <Wrench size={19} />
                </span>

                <p className="text-xs font-bold text-white">
                  Expert care
                </p>
              </div>

            </div>
          </div>

          {/* Security footer */}
          <div className="relative z-10 border-t border-white/10 pt-5">

            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-[10px] text-slate-400">

              <span className="flex items-center gap-1.5">
                <LockKeyhole size={13} className="text-emerald-400" />
                256-Bit TLS
              </span>

              <span className="flex items-center gap-1.5">
                <ShieldCheck size={13} className="text-emerald-400" />
                SOC 2 Type II
              </span>

              <span className="flex items-center gap-1.5">
                <Wrench size={13} className="text-emerald-400" />
                ASE Certified
              </span>

            </div>

            <p className="mt-3 text-[10px] text-slate-500">
              © {new Date().getFullYear()} AutoCare Technologies Inc.
            </p>

          </div>
        </aside>
        <section className="flex min-h-screen min-w-0 flex-col bg-white px-5 sm:px-8 lg:px-10 xl:px-14">

          {/* Top navigation */}
          <header className="flex min-h-[75px] flex-wrap items-center justify-between gap-4 border-b border-slate-200 py-4">

            <div className="flex items-center gap-2 text-[10px] font-extrabold tracking-wider text-[#3d6796] sm:text-xs">
              <ShieldCheck size={20} />
              SECURE ACCESS GATEWAY
            </div>

            <nav className="flex items-center gap-3 sm:gap-5">

              <button
                type="button"
                onClick={() =>
                  showNotice(
                    "Please contact AutoCare support for account assistance."
                  )
                }
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-orange-600 sm:text-sm"
              >
                <CircleHelp size={16} />
                Support
              </button>

              <Link
                to="/"
                className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold transition hover:border-orange-300 hover:bg-orange-50 sm:text-sm"
              >
                <CarFront size={16} />
                Book as Guest
              </Link>

            </nav>
          </header>

          {/* Login form content */}
          <div className="mx-auto flex w-full max-w-[780px] flex-1 flex-col justify-center py-8 sm:py-10">

            {/* Register / Login tabs */}
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#dce4f3] bg-[#eef3ff] p-1.5 shadow-sm">

              <Link
                to="/register"
                className="flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-2 text-center text-xs font-semibold text-slate-700 transition hover:bg-white sm:text-sm"
              >
                <UserRoundPlus size={17} />
                <span>Create Account / Register</span>
              </Link>

              <div
                aria-current="page"
                className="flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-white px-2 text-xs font-bold text-slate-950 shadow-sm sm:text-sm"
              >
                <ArrowRight size={17} className="text-[#ff6b1a]" />
                Sign In
              </div>

            </div>

            {/* Heading */}
            <div className="mt-7">

              <h2 className="text-[23px] font-extrabold leading-tight tracking-tight text-[#0b1f33] sm:text-[27px]">
                Sign In to Your AutoCare Account
              </h2>

              <p className="mt-2 text-sm leading-6 text-[#555b64]">
                Access your live bay telemetry, active appointments,
                and service records.
              </p>

            </div>

            {/* Security notice */}
            <div className="mt-5 flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50/70 px-3 py-2.5 text-xs font-medium text-blue-800">
              <ShieldCheck size={16} />
              Secure account access for your vehicle care
            </div>

            {/* Social login placeholders */}
            <div className="mx-auto mt-7 grid w-full max-w-[430px] grid-cols-2 gap-3">

              <button
                type="button"
                onClick={() =>
                  showNotice(
                    "Google sign-in requires Google OAuth configuration."
                  )
                }
                className="flex h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold transition hover:bg-slate-50"
              >
                <span className="bg-gradient-to-r from-blue-500 via-green-500 to-red-500 bg-clip-text text-lg font-extrabold text-transparent">
                  G
                </span>
                Google
              </button>

              <button
                type="button"
                onClick={() =>
                  showNotice(
                    "Apple ID sign-in requires Apple authentication configuration."
                  )
                }
                className="flex h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold transition hover:bg-slate-50"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4 fill-current"
                  aria-hidden="true"
                >
                  <path d="M16.37 12.1c.02 2.1 1.84 2.8 1.86 2.81-.02.05-.29 1.01-.96 2-.58.86-1.18 1.72-2.12 1.74-.92.02-1.22-.56-2.28-.56-1.05 0-1.39.54-2.26.58-.91.04-1.6-.93-2.19-1.79-1.2-1.74-2.12-4.92-.89-7.07a3.38 3.38 0 0 1 2.85-1.74c.89-.02 1.73.6 2.28.6.54 0 1.56-.75 2.63-.64.45.02 1.72.18 2.53 1.37-.07.04-1.51.88-1.49 2.7ZM14.66 5.8c.48-.58.8-1.39.71-2.2-.69.03-1.53.46-2.03 1.04-.45.52-.85 1.34-.74 2.13.77.06 1.57-.39 2.06-.97Z" />
                </svg>
                Apple ID
              </button>

            </div>

            {/* Divider */}
            <div className="my-7 flex items-center gap-4 text-[10px] font-semibold tracking-wide text-slate-500">
              <div className="h-px flex-1 bg-slate-200" />
              <span>OR SIGN IN WITH EMAIL</span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            {/* Login form */}
            <form onSubmit={handleSubmit} noValidate>

              {/* Error */}
              {error && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  <AlertCircle size={17} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Notice */}
              {notice && (
                <div
                  role="status"
                  className="mb-4 flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800"
                >
                  <CircleHelp size={17} className="mt-0.5 shrink-0" />
                  <span>{notice}</span>
                </div>
              )}

              {/* Email */}
              <label
                htmlFor="login-email"
                className="mb-2 block text-[11px] font-semibold tracking-wide text-[#14263d]"
              >
                Email Address or Fleet ID
              </label>

              <div className="flex min-h-[48px] items-center gap-3 rounded-lg border border-slate-300 px-3 transition focus-within:border-orange-400 focus-within:ring-2 focus-within:ring-orange-100">

                <Mail size={18} className="shrink-0 text-slate-500" />

                <input
                  id="login-email"
                  name="email"
                  type="text"
                  autoComplete="username"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="w-full min-w-0 border-0 bg-transparent py-3 text-sm outline-none placeholder:text-slate-400"
                  required
                  maxLength={254}
                  disabled={loading}
                />

              </div>

              {/* Password */}
              <label
                htmlFor="login-password"
                className="mb-2 mt-5 block text-[11px] font-semibold tracking-wide text-[#14263d]"
              >
                Password
              </label>

              <div className="flex min-h-[48px] items-center gap-3 rounded-lg border border-slate-300 px-3 transition focus-within:border-orange-400 focus-within:ring-2 focus-within:ring-orange-100">

                <KeyRound size={18} className="shrink-0 text-slate-500" />

                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full min-w-0 border-0 bg-transparent py-3 text-sm outline-none placeholder:text-slate-400"
                  required
                  maxLength={128}
                  disabled={loading}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="shrink-0 text-slate-500 transition hover:text-slate-900"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  disabled={loading}
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>

              </div>

              {/* Remember device */}
              <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-3">

                <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600">

                  <input
                    type="checkbox"
                    checked={rememberDevice}
                    onChange={(event) =>
                      setRememberDevice(event.target.checked)
                    }
                    className="peer sr-only"
                    disabled={loading}
                  />

                  <span className="flex h-[18px] w-[18px] items-center justify-center rounded border border-slate-300 bg-white text-transparent transition peer-checked:border-[#ff6b1a] peer-checked:bg-[#ff6b1a] peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-orange-300">
                    <Check size={13} />
                  </span>

                  Remember this device for 30 days

                </label>

                <span className="inline-flex items-center gap-1 rounded border border-blue-100 bg-blue-50 px-1.5 py-1 text-[10px] text-blue-800">
                  <Fingerprint size={12} />
                  FIDO2 Ready
                </span>

                <Link
                  to="/forgot-password"
                  className="ml-auto text-xs font-semibold text-[#f4510b] transition hover:underline"
                >
                  Forgot Password?
                </Link>

              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="mt-6 flex min-h-[49px] w-full items-center justify-center gap-2 rounded-lg bg-[#ff6b1a] px-4 py-3 text-sm font-bold text-white shadow-md shadow-orange-100 transition hover:bg-[#ed5c0c] focus:outline-none focus:ring-4 focus:ring-orange-200 disabled:cursor-not-allowed disabled:opacity-70"
              >

                {loading ? (
                  <>
                    <LoaderCircle size={19} className="animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign In to AutoCare
                    <ArrowRight size={19} />
                  </>
                )}

              </button>

            </form>

            {/* Register link */}
            <p className="mt-7 text-center text-xs leading-6 text-slate-600">
              Don't have an AutoCare account?{" "}

              <Link
                to="/register"
                className="inline-flex items-center gap-1 font-semibold text-[#f4510b] transition hover:underline"
              >
                Create an Account &amp; Register
                <ArrowRight size={14} />
              </Link>
            </p>

            {/* Help card */}
            <div className="mt-7 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">

              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                <CircleHelp size={19} />
              </span>

              <span className="min-w-0 flex-1">
                <strong className="block text-xs font-bold text-slate-800">
                  Need help accessing your account?
                </strong>

                <small className="mt-1 block text-[11px] leading-5 text-slate-500">
                  Contact our support team if you are having trouble signing in.
                </small>
              </span>

              <a
                href="mailto:support@autocare.example"
                aria-label="Email AutoCare support"
                className="shrink-0 text-slate-500 transition hover:text-orange-600"
              >
                <ArrowUpRight size={18} />
              </a>

            </div>

          </div>

          {/* Footer */}
          <footer className="grid grid-cols-2 gap-4 border-t border-slate-200 py-6 text-[10px] leading-5 text-slate-600 sm:grid-cols-4 lg:grid-cols-[0.8fr_0.8fr_1.05fr_0.9fr_1.65fr]">

            <Link to="/terms" className="hover:text-orange-600">
              Terms of Service
            </Link>

            <Link to="/privacy" className="hover:text-orange-600">
              Privacy Policy
            </Link>

            <Link to="/security" className="hover:text-orange-600">
              Security Architecture
            </Link>

            <button
              type="button"
              onClick={() =>
                showNotice("System status information is not configured yet.")
              }
              className="text-left hover:text-orange-600"
            >
              Status Dashboard
            </button>

            <div className="col-span-2 flex items-center gap-2 text-slate-500 sm:col-span-4 lg:col-span-1">
              <Shield size={17} className="shrink-0" />

              <span>
                Protected session
                <br />
                Secure account access
              </span>
            </div>

          </footer>

        </section>

      </div>
    </main>
  );
}
