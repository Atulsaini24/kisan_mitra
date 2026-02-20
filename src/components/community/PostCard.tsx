
import React, { useState } from 'react';
import { Post, communityService } from '@/services/community.service';
import { Heart, MessageCircle, Share2, User } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { formatDistanceToNow } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { CommentSection } from './CommentSection';

interface PostCardProps {
    post: Post;
    onUpdate?: () => void;
}

export function PostCard({ post, onUpdate }: PostCardProps) {
    const [isLiked, setIsLiked] = useState(post.user_has_liked || false);
    const [likesCount, setLikesCount] = useState(post.likes_count);
    const [showComments, setShowComments] = useState(false);
    const [isLikeLoading, setIsLikeLoading] = useState(false);

    const handleLike = async () => {
        if (isLikeLoading) return;
        setIsLikeLoading(true);

        // Optimistic update
        const newIsLiked = !isLiked;
        setIsLiked(newIsLiked);
        setLikesCount(prev => newIsLiked ? prev + 1 : Math.max(0, prev - 1));

        try {
            await communityService.toggleLike(post.id, newIsLiked);
        } catch (error) {
            // Revert on error
            console.error('Failed to toggle like', error);
            setIsLiked(!newIsLiked);
            setLikesCount(prev => !newIsLiked ? prev + 1 : Math.max(0, prev - 1));
        } finally {
            setIsLikeLoading(false);
        }
    };

    const handleShare = () => {
        if (navigator.share) {
            navigator.share({
                title: post.title,
                text: post.content,
                url: window.location.href
            }).catch(console.error);
        } else {
            // Fallback copy to clipboard
            navigator.clipboard.writeText(window.location.href);
            // Could show toast here
        }
    };

    return (
        <Card className="w-full mb-4 overflow-hidden border-border/40 shadow-sm hover:shadow-md transition-shadow duration-200">
            <CardHeader className="flex flex-row items-center gap-4 p-4 pb-2">
                <Avatar>
                    <AvatarImage src={`https://api.dicebear.com/7.x/initials/svg?seed=${post.author?.name || 'User'}`} />
                    <AvatarFallback><User className="w-4 h-4" /></AvatarFallback>
                </Avatar>
                <div className="flex flex-col">
                    <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">{post.author?.name || 'Anonymous Farmer'}</span>
                        <span className="text-xs text-muted-foreground">• {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}</span>
                    </div>
                    {post.author?.location && (
                        <span className="text-xs text-muted-foreground">
                            📍 {post.author.location.name || 'India'}
                        </span>
                    )}
                </div>
                {post.category && (
                    <Badge variant="secondary" className="ml-auto text-xs">
                        {post.category}
                    </Badge>
                )}
            </CardHeader>

            <CardContent className="p-4 pt-0">
                <h3 className="font-bold text-lg mb-2">{post.title}</h3>
                <p className="text-sm text-foreground/80 whitespace-pre-wrap mb-3">{post.content}</p>

                {post.images && post.images.length > 0 && (
                    <div className="rounded-lg overflow-hidden border border-border/50 mt-2">
                        <img
                            src={post.images[0]}
                            alt="Post attachment"
                            className="w-full h-auto max-h-[400px] object-cover"
                            loading="lazy"
                        />
                    </div>
                )}
            </CardContent>

            <CardFooter className="p-2 bg-muted/30 flex flex-col items-stretch">
                <div className="flex items-center justify-between w-full">
                    <Button
                        variant="ghost"
                        size="sm"
                        className={`gap-2 ${isLiked ? 'text-red-500 hover:text-red-600' : 'text-muted-foreground'}`}
                        onClick={handleLike}
                    >
                        <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                        <span>{likesCount}</span>
                    </Button>

                    <Button
                        variant="ghost"
                        size="sm"
                        className="gap-2 text-muted-foreground"
                        onClick={() => setShowComments(!showComments)}
                    >
                        <MessageCircle className="w-4 h-4" />
                        <span>{post.comments_count}</span>
                    </Button>

                    <Button
                        variant="ghost"
                        size="sm"
                        className="gap-2 text-muted-foreground"
                        onClick={handleShare}
                    >
                        <Share2 className="w-4 h-4" />
                        <span className="sr-only">Share</span>
                    </Button>
                </div>

                {showComments && (
                    <div className="w-full mt-2">
                        <Separator className="mb-4" />
                        <CommentSection postId={post.id} />
                    </div>
                )}
            </CardFooter>
        </Card>
    );
}
