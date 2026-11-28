import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Cpu,
  Droplets,
  Fan,
  Fuel,
  Gauge,
  LineChart,
  Mail,
  MapPin,
  Moon,
  Package,
  Phone,
  Settings,
  ShieldCheck,
  Snowflake,
  Sun,
  ThermometerSnowflake,
  Truck,
  UserCheck,
  UserPlus,
  Wrench
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { getRoleHomePath } from '../routes/ProtectedRoute';

const features = [
  {
    icon: CalendarCheck,
    title: 'Smart Service Reminders',
    desc: 'Automatic 6-month maintenance reminders calculated from your last completed service — never forget a checkup again.'
  },
  {
    icon: AlertTriangle,
    title: 'Instant Complaint Tracking',
    desc: 'Raise a complaint with photo evidence and follow its journey from Pending to Closed on a live progress tracker.'
  },
  {
    icon: UserCheck,
    title: 'Technician Assignment',
    desc: 'Admins assign the right technician instantly, with mobile number and scheduled time shared with the customer.'
  },
  {
    icon: ShieldCheck,
    title: 'Warranty Visibility',
    desc: 'Every dashboard shows live warranty status so customers know exactly what is covered, and for how long.'
  },
  {
    icon: LineChart,
    title: 'Admin Reports & GST Billing',
    desc: 'Monthly service charts, revenue totals, itemized worker bills, and downloadable PDF tax invoices.'
  },
  {
    icon: Moon,
    title: 'Light & Dark Mode',
    desc: 'A polished glassmorphism interface that looks just as good at night as it does during the day.'
  }
];

const catalogServices = [
  { icon: Fan, label: 'General Maintenance' },
  { icon: Fuel, label: 'Gas Leakage / Refilling' },
  { icon: Droplets, label: 'Water Leakage' },
  { icon: ThermometerSnowflake, label: 'AC Not Cooling' },
  { icon: Wrench, label: 'AC Installation' },
  { icon: Package, label: 'AC Not Turning On' },
  { icon: Cpu, label: 'Unusual Noise & PCB' },
  { icon: Settings, label: 'Compressor Issue' }
];

const LandingPage = () => {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();

  return (
    <div className="min-h-screen">
      {/* Navbar */}
      <nav className="cc-surface cc-border sticky top-0 z-40 border-b backdrop-blur-md">
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 font-display text-xl font-extrabold">
            <Snowflake className="h-6 w-6 text-blue-600" />
            <span>CoolCare</span>
          </Link>

          <ul className="hidden items-center gap-8 text-sm font-semibold md:flex">
            <li><a href="#features" className="hover:text-blue-600">Features</a></li>
            <li><a href="#services" className="hover:text-blue-600">Services</a></li>
            <li><a href="#how-it-works" className="hover:text-blue-600">How it Works</a></li>
          </ul>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="cc-surface-2 cc-border flex h-9 w-9 items-center justify-center rounded-xl border"
              aria-label="Toggle dark mode"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
            {user ? (
              <Link
                to={getRoleHomePath(user.role)}
                className="cc-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold"
              >
                <Gauge className="h-4 w-4" /> Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="cc-border cc-surface rounded-xl border px-4 py-2 text-sm font-semibold hover:border-blue-600 hover:text-blue-600"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="cc-btn-primary rounded-xl px-4 py-2 text-sm font-semibold"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <header className="cc-hero-gradient relative overflow-hidden py-20 text-white sm:py-28">
        <div className="vent-texture pointer-events-none absolute inset-0 opacity-40" />
        <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-semibold">
              <CheckCircle2 className="h-4 w-4 text-sky-300" /> Trusted AC service, end to end
            </span>
            <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">
              Keep every AC unit <span className="text-sky-300">running cool,</span> all year round.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/85">
              CoolCare is a complete AC service management platform — raise complaints, track assigned technicians, approve GST invoices, and never miss a 6-month maintenance cycle again.
            </p>
            <div className="mt-8 flex flex-wrap gap-3.5">
              <Link
                to="/register"
                className="cc-btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold"
              >
                <UserPlus className="h-4 w-4" /> Create Free Account
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-white/40 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Portal Login <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-10 flex flex-wrap gap-8">
              <div>
                <strong className="font-display block text-2xl font-bold">12,400+</strong>
                <span className="text-xs text-white/75">Services Completed</span>
              </div>
              <div>
                <strong className="font-display block text-2xl font-bold">4.8/5</strong>
                <span className="text-xs text-white/75">Customer Rating</span>
              </div>
              <div>
                <strong className="font-display block text-2xl font-bold">24/7</strong>
                <span className="text-xs text-white/75">Support Response</span>
              </div>
            </div>
          </div>

          <div className="flex justify-center lg:col-span-5">
            <div className="relative flex h-72 w-72 items-center justify-center rounded-full border border-white/25 bg-white/10 shadow-[0_0_80px_rgba(56,189,248,0.35)] backdrop-blur-md">
              <div className="cc-gauge-ring pointer-events-none absolute inset-3.5 rounded-full border-2 border-dashed border-sky-300/45" />
              <div className="cc-surface absolute -top-2 -right-3 hidden items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold shadow-xl sm:flex">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Service Confirmed
              </div>
              <div className="cc-surface absolute bottom-3 -left-6 hidden items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold shadow-xl sm:flex">
                <Truck className="h-4 w-4 text-emerald-500" /> Technician on the way
              </div>
              <div className="text-center">
                <Snowflake className="mx-auto mb-1.5 h-7 w-7 animate-pulse text-sky-300" />
                <div className="font-display text-5xl font-extrabold">24°C</div>
                <div className="mt-1 text-xs tracking-widest text-white/75">OPTIMAL COOLING</div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Features */}
      <section className="py-20" id="features">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-blue-600">Why CoolCare</span>
            <h2 className="font-display mt-2 text-3xl font-bold">Everything you need to manage AC service</h2>
            <p className="cc-text-muted mt-3 text-sm leading-relaxed">
              From raising a complaint to tracking technician arrival and downloading verified PDF invoices, CoolCare keeps customers, technicians, and admins in sync.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="cc-surface cc-border rounded-2xl border p-6 shadow-xs transition hover:-translate-y-0.5 hover:shadow-lg">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-linear-to-br from-blue-600 to-sky-400 text-white">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h4 className="font-display text-base font-bold">{f.title}</h4>
                  <p className="cc-text-muted mt-2 text-sm leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Service Catalog */}
      <section className="cc-surface-2 py-20" id="services">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto mb-12 max-w-xl text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-blue-600">Service Catalog</span>
            <h2 className="font-display mt-2 text-3xl font-bold">Book any AC service in a few clicks</h2>
            <p className="cc-text-muted mt-2 text-sm">Split or window, every brand, every issue — our technicians handle it all.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {catalogServices.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="cc-surface cc-border flex items-center gap-3 rounded-2xl border p-4 shadow-xs">
                  <Icon className="h-5 w-5 shrink-0 text-blue-600" />
                  <span className="text-sm font-semibold">{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section className="py-20" id="how-it-works">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto mb-12 max-w-xl text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-blue-600">Simple Process</span>
            <h2 className="font-display mt-2 text-3xl font-bold">Booked and serviced in three steps</h2>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {[
              { n: 1, title: 'Raise a Request', desc: 'Select your AC brand, model, and issue — pick a preferred date and time.' },
              { n: 2, title: 'Get Assigned', desc: 'Our admin team approves your request and assigns a verified technician nearby.' },
              { n: 3, title: 'Track, Pay & Review', desc: 'Follow live status updates, download your PDF bill, and rate the service.' }
            ].map((s) => (
              <div key={s.n} className="text-center">
                <div className="cc-frost mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border-2 border-blue-400 font-display text-lg font-extrabold text-blue-600">
                  {s.n}
                </div>
                <h4 className="font-display text-base font-bold">{s.title}</h4>
                <p className="cc-text-muted mt-2 text-sm">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 pb-16 sm:px-6">
        <div className="vent-texture relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-linear-to-br from-blue-700 via-blue-600 to-sky-400 px-6 py-16 text-center text-white shadow-xl">
          <h2 className="font-display text-3xl font-bold">Ready to keep your AC in perfect shape?</h2>
          <p className="mt-3 text-sm text-white/85">Join thousands of customers who trust CoolCare for reliable, on-time AC service.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3.5">
            <Link to="/register" className="rounded-xl bg-white px-6 py-3 text-sm font-bold text-blue-700 shadow-md">
              Create Free Account
            </Link>
            <Link to="/login" className="rounded-xl border border-white/50 px-6 py-3 text-sm font-bold text-white hover:bg-white/10">
              Log In
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="cc-border border-t py-12">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div>
            <div className="mb-3 flex items-center gap-2 font-display text-lg font-extrabold">
              <Snowflake className="h-5 w-5 text-blue-600" /> CoolCare
            </div>
            <p className="cc-text-muted text-sm leading-relaxed">
              Professional AC installation, repair and maintenance — managed end to end on one platform.
            </p>
          </div>
          <div>
            <h5 className="font-display mb-3 text-sm font-bold">Product</h5>
            <ul className="cc-text-muted space-y-2 text-sm">
              <li><a href="#features">Features</a></li>
              <li><a href="#services">Services</a></li>
              <li><Link to="/register">Sign Up</Link></li>
            </ul>
          </div>
          <div>
            <h5 className="font-display mb-3 text-sm font-bold">Portal</h5>
            <ul className="cc-text-muted space-y-2 text-sm">
              <li><Link to="/login">Unified Login</Link></li>
              <li><Link to="/forgot-password">Forgot Password</Link></li>
              <li><Link to="/register">Customer Register</Link></li>
            </ul>
          </div>
          <div>
            <h5 className="font-display mb-3 text-sm font-bold">Contact</h5>
            <ul className="cc-text-muted space-y-2 text-sm">
              <li className="flex items-center gap-2"><Phone className="h-4 w-4 text-blue-600" /> +91 98765 43210</li>
              <li className="flex items-center gap-2"><Mail className="h-4 w-4 text-blue-600" /> support@coolcare.com</li>
              <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-blue-600" /> Madurai, Tamil Nadu</li>
            </ul>
          </div>
        </div>
        <div className="cc-border cc-text-muted mx-auto mt-10 max-w-6xl border-t px-4 pt-6 text-center text-xs">
          &copy; {new Date().getFullYear()} CoolCare AC Service Management System. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
