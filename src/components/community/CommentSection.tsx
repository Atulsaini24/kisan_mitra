
import React, { useState, useEffect } from 'react';
import { communityService, Comment } from '@/services/community.service';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { User, Send, Loader2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useToast } from '@/components/ui/use-toast';

interface CommentSectionProps {
    postId: string;
}

export function CommentSection({ postId }: CommentSectionProps) {
    const [comments, setComments] = useState<Comment[]>([]);
    const [loading, setLoading] = useState(true);
    const [newComment, setNewComment] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        loadComments();
    }, [postId]);

    const loadComments = async () => {
        try {
            const data = await communityService.getComments(postId);
            setComments(data);
        } catch (error) {
            console.error('Failed to load comments', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newComment.trim()) return;

        setSubmitting(true);
        try {
            const comment = await communityService.addComment(postId, newComment);
            setComments(prev => [...prev, comment]);
            setNewComment('');
        } catch (error) {
            console.error(error);
            toast({
                title: "Error",
                description: "Failed to post comment",
                variant: "destructive"
            });
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div className="p-4 text-center text-sm text-muted-foreground">Loading comments...</div>;

    return (
        <div className="space-y-4">
            {comments.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-2">No comments yet. Be the first!</p>
            ) : (
                <div className="space-y-3">
                    {comments.map((comment) => (
                        <div key={comment.id} className="flex gap-3 text-sm">
                            <Avatar className="w-8 h-8">
                                <AvatarImage src={`https://api.dicebear.com/7.x/initials/svg?seed=${comment.author?.name || 'User'}`} />
                                <AvatarFallback><User className="w-4 h-4" /></AvatarFallback>
                            </Avatar>
                            <div className="flex-1 bg-muted/40 p-2 rounded-lg">
                                <div className="flex items-center justify-between mb-1">
                                    <span className="font-semibold">{comment.author?.name || 'Anonymous'}</span>
                                    <span className="text-xs text-muted-foreground">{formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}</span>
                                </div>
                                <p className="text-foreground/90">{comment.content}</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <form onSubmit={handleSubmit} className="flex items-center gap-2 mt-2">
                <Input
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Write a comment..."
                    className="flex-1 h-9"
                />
                <Button type="submit" size="sm" disabled={submitting || !newComment.trim()}>
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </Button>
            </form>
        </div>
    );
}
