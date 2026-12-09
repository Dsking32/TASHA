import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Bus, CalendarClock, Route as RouteIcon } from 'lucide-react';
import Scribble from '../../components/ui/Scribble';
import { useAdminAuth } from '../../context/AdminAuthContext';
import AuthShell from '../../components/layout/AuthShell';
import Field from '../../components/ui/Field';
import Button from '../../components/ui/Button';
import { PHOTOS } from '../../constants/images';

export default function AdminLogin() {
  const { login, status } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  if (status === 'authed') return <Navigate to="/admin" replace />;

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setErrors({});
    setLoading(true);
    try {
      await login(form);
      const from = location.state?.from;
      navigate(from ? `${from.pathname}${from.search || ''}` : '/admin', { replace: true });
    } catch (err) {
      setFormError(err.message);
      setErrors(err.errors || {});
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper pt-4">
      <AuthShell
        eyebrow="TASHA staff"
        title="Sign in to the admin panel"
        subtitle="Run trips, the fleet and routes. Use the staff account an admin set up for you."
        photo={PHOTOS.motorPark}
        headline={
          <>
            Keep Nigeria <Scribble delay={500}>moving</Scribble>.
          </>
        }
        points={[
          { icon: CalendarClock, text: 'Schedule trips for weeks in one go' },
          { icon: Bus, text: 'See every bus, seat and passenger' },
          { icon: RouteIcon, text: 'Set routes, terminals and fares' },
        ]}
      >
        <form onSubmit={onSubmit} className="space-y-5">
          <Field label="Work email" name="email" type="email" value={form.email} onChange={onChange} error={errors.email?.[0]} required autoComplete="username" />
          <Field label="Password" name="password" type="password" value={form.password} onChange={onChange} error={errors.password?.[0]} required autoComplete="current-password" />
          {formError && <p className="text-sm font-semibold text-alert">{formError}</p>}
          <Button type="submit" loading={loading} className="w-full">
            Sign in
          </Button>
        </form>
        <p className="mt-8 text-center text-sm text-slate">
          Forgot your password?{' '}
          <Link to="/forgot-password" className="font-bold text-rose hover:text-rose-dark">
            Reset it with your work email
          </Link>
        </p>
      </AuthShell>
    </div>
  );
}
