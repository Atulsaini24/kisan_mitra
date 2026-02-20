import React, { useState, useEffect } from 'react';
import { communityService, Post } from '@/services/community.service';
import { PostCard } from '@/components/community/PostCard';
import { CreatePostDialog } from '@/components/community/CreatePostDialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader2, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/supabase';

export function CommunityPage() {
    console.log("CommunityPage Component Rendering");
    const [posts, setPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [hasError, setHasError] = useState(false);
    const [tab, setTab] = useState('all');
    const { toast } = useToast();
    const navigate = useNavigate();

    useEffect(() => {
        loadPosts(1, true);
    }, [tab]);

    const loadPosts = async (tmplPage: number, reset: boolean = false) => {
        if (reset) {
            setLoading(true);
            setPosts([]);
            setHasError(false);
        }

        try {
            const newPosts = await communityService.getPosts(tmplPage);

            // Client-side filtering for 'My Posts' (MVP)
            let filteredPosts = newPosts;
            if (tab === 'my') {
                const { data: { user } } = await supabase.auth.getUser();
                if (user) {
                    filteredPosts = newPosts.filter(p => p.user_id === user.id);
                }
            }

            if (filteredPosts.length === 0) {
                if (reset) {
                    // If reset and no posts, just show empty
                } else {
                    setHasMore(false);
                }
            }

            setPosts(prev => reset ? filteredPosts : [...prev, ...filteredPosts]);
            setPage(tmplPage);
        } catch (error) {
            console.error("Community load error:", error);
            setHasError(true);
            toast({
                title: "Error",
                description: "Failed to load posts. Please try again.",
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    };

    const handleLoadMore = () => {
        loadPosts(page + 1);
    };

    const handlePostCreated = () => {
        loadPosts(1, true);
    };

    const handleBack = () => {
        navigate('/');
    };

    if (hasError) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[50vh] p-6 text-center">
                <AlertTriangle className="w-12 h-12 text-destructive mb-4" />
                <h2 className="text-xl font-bold mb-2">Something went wrong</h2>
                <p className="text-muted-foreground mb-4">We couldn't load the community feed. Please check your connection.</p>
                <div className="flex gap-4">
                    <Button variant="outline" onClick={handleBack}>Go Home</Button>
                    <Button onClick={() => loadPosts(1, true)}>Try Again</Button>
                </div>
            </div>
        );
    }

    return (
        <div className="container max-w-2xl mx-auto px-4 py-6 pb-24">
            <header className="flex items-center gap-4 mb-6">
                <Button variant="ghost" size="icon" onClick={handleBack} className="-ml-2">
                    <ArrowLeft className="w-6 h-6" />
                </Button>
                <div className="flex-1">
                    <h1 className="text-2xl font-bold">Kisan Community 🌾</h1>
                    <p className="text-muted-foreground text-sm">Connect with fellow farmers</p>
                </div>
                {/* Desktop Create Button */}
                <div className="hidden md:block">
                    <CreatePostDialog onPostCreated={handlePostCreated} />
                </div>
            </header>

            <Tabs defaultValue="all" value={tab} onValueChange={setTab} className="mb-6">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="all">All Posts</TabsTrigger>
                    <TabsTrigger value="my">My Posts</TabsTrigger>
                </TabsList>
            </Tabs>

            {loading && posts.length === 0 ? (
                <div className="flex justify-center py-8">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
            ) : (
                <div className="space-y-4">
                    {posts.length === 0 ? (
                        <div className="text-center py-12 text-muted-foreground">
                            <p>No posts yet. Be the first to share!</p>
                        </div>
                    ) : (
                        posts.map(post => (
                            <PostCard key={post.id} post={post} />
                        ))
                    )}

                    {hasMore && posts.length > 0 && (
                        <div className="flex justify-center pt-4">
                            <Button variant="outline" onClick={handleLoadMore}>
                                Load More
                            </Button>
                        </div>
                    )}
                </div>
            )}

            {/* Mobile Floating Action Button */}
            <div className="fixed bottom-20 right-4 md:hidden z-50">
                <CreatePostDialog onPostCreated={handlePostCreated} />
            </div>
        </div>
    );
}
