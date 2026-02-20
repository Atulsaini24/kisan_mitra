import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authClient } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { ArrowLeft, Loader2, Mail, Lock, User } from 'lucide-react';
import { z } from 'zod';

const authSchema = z.object({
    email: z.string().email("Invalid email address"),
    password: z.string().min(6, "Password must be at least 6 characters"),
    name: z.string().optional(),
});

export default function Auth() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [loading, setLoading] = useState(false);
    const [isSignUp, setIsSignUp] = useState(false);

    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { toast } = useToast();

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            // Validate
            authSchema.parse({ email, password, name: isSignUp ? name : undefined });

            if (isSignUp) {
                if (!name) throw new Error("Name is required");
                const { data, error } = await authClient.signUp.email({
                    email,
                    password,
                    name,
                });
                if (error) throw error;

                toast({ title: "Account created!", description: "Welcome to KisanMitra!" });
            } else {
                const { data, error } = await authClient.signIn.email({
                    email,
                    password,
                });
                if (error) throw error;

                toast({ title: "Welcome back!", description: "Successfully logged in." });
            }

            // Get the redirect URL from query params, default to home
            const redirectTo = searchParams.get('redirect') || '/';

            // Navigate and reload to ensure auth state is updated
            navigate(redirectTo);
            // Small delay before reload to ensure navigation completes
            setTimeout(() => window.location.reload(), 100);
        } catch (error: any) {
            console.error("Auth error:", error);
            toast({
                title: "Authentication Error",
                description: error.message || "Something went wrong",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-green-50 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 border border-green-100">
                <Button variant="ghost" className="mb-6 -ml-2" onClick={() => navigate('/')}>
                    <ArrowLeft className="w-4 h-4 mr-2" /> Back
                </Button>

                <h1 className="text-3xl font-bold text-gray-900 mb-2">
                    {isSignUp ? 'Join KisanMitra' : 'Welcome Back'}
                </h1>
                <p className="text-gray-500 mb-8">
                    {isSignUp ? 'Create an account to get started' : 'Log in to access your history'}
                </p>

                <form onSubmit={handleAuth} className="space-y-4">
                    {isSignUp && (
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Full Name</label>
                            <div className="relative">
                                <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                                <Input
                                    placeholder="Your Name"
                                    className="pl-9"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                />
                            </div>
                        </div>
                    )}

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Email</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                            <Input
                                type="email"
                                placeholder="email@example.com"
                                className="pl-9"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Password</label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                            <Input
                                type="password"
                                placeholder="••••••"
                                className="pl-9"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </div>
                    </div>

                    <Button type="submit" className="w-full" disabled={loading}>
                        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        {isSignUp ? 'Create Account' : 'Sign In'}
                    </Button>
                </form>

                <div className="mt-6 text-center">
                    <button
                        type="button"
                        className="text-sm text-green-600 hover:text-green-700 font-medium"
                        onClick={() => setIsSignUp(!isSignUp)}
                    >
                        {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
                    </button>
                </div>
            </div>
        </div>
    );
}
