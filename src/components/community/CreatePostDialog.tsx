import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ImagePlus, Loader2, X, Plus } from "lucide-react";
import { communityService } from "@/services/community.service";
import { authClient } from "@/lib/auth-client";
import { useToast } from "@/components/ui/use-toast";
import { useNavigate } from "react-router-dom";

interface CreatePostDialogProps {
    onPostCreated: () => void;
}

export function CreatePostDialog({ onPostCreated }: CreatePostDialogProps) {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [user, setUser] = useState<any>(null);
    const { toast } = useToast();
    const navigate = useNavigate();

    // Check auth on open or mount
    useEffect(() => {
        if (open) {
            checkAuth();
        }
    }, [open]);

    const checkAuth = async () => {
        const session = await authClient.getSession();
        // Better Auth returns { data: { session, user } } or { error }
        if (session.data?.user) {
            setUser(session.data.user);
        } else {
            setUser(null);
        }
    };

    // Form State
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [category, setCategory] = useState('General');
    const [imageFile, setImageFile] = useState<File | null>(null);

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setImageFile(e.target.files[0]);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!user) {
            toast({
                title: "Login Required",
                description: "You must be logged in to post.",
                action: <Button variant="outline" onClick={() => navigate('/auth')}>Login</Button>
            });
            return;
        }

        setLoading(true);

        try {
            let imageUrls: string[] = [];

            // Note: Image upload disabled for mock data
            // In production, implement proper image upload to your storage service
            if (imageFile) {
                // For now, just use a placeholder URL
                imageUrls.push(`/placeholder-image-${Date.now()}.jpg`);
            }

            // Create Post
            await communityService.createPost({
                title,
                content,
                category,
                images: imageUrls
            });

            toast({
                title: "Post Created!",
                description: "Your post has been shared with the community.",
            });

            setOpen(false);
            onPostCreated();

            // Reset form
            setTitle('');
            setContent('');
            setImageFile(null);

        } catch (error) {
            console.error(error);
            toast({
                title: "Error",
                description: "Failed to create post. Please try again.",
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className="rounded-full shadow-lg gap-2">
                    <Plus className="w-4 h-4" />
                    Create Post
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Create Community Post</DialogTitle>
                    <DialogDescription>
                        Share your farming experience or ask a question.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid w-full gap-1.5">
                        <Label htmlFor="title">Title</Label>
                        <Input
                            id="title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="e.g., Best fertilizer for wheat?"
                            required
                        />
                    </div>

                    <div className="grid w-full gap-1.5">
                        <Label htmlFor="category">Category</Label>
                        <Select value={category} onValueChange={setCategory}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="General">General</SelectItem>
                                <SelectItem value="Crops">Crops</SelectItem>
                                <SelectItem value="Pests">Pests</SelectItem>
                                <SelectItem value="Market">Market Prices</SelectItem>
                                <SelectItem value="Equipment">Equipment</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="grid w-full gap-1.5">
                        <Label htmlFor="content">Content</Label>
                        <Textarea
                            id="content"
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            placeholder="Describe your question or story..."
                            required
                            className="min-h-[100px]"
                        />
                    </div>

                    <div className="grid w-full gap-1.5">
                        <Label htmlFor="image">Image (Optional)</Label>
                        <Input id="image" type="file" accept="image/*" onChange={handleImageChange} />
                    </div>

                    <DialogFooter>
                        <Button type="submit" disabled={loading}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Post
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
