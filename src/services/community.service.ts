// Mock Community Service - Using local mock data instead of Supabase
// TODO: Replace with proper API calls to backend Prisma endpoints

export interface Post {
    id: string;
    user_id: string;
    title: string;
    content: string;
    images: string[];
    category: string;
    likes_count: number;
    comments_count: number;
    created_at: string;
    author?: {
        name: string;
        location: any;
    };
    user_has_liked?: boolean;
}

export interface Comment {
    id: string;
    post_id: string;
    user_id: string;
    content: string;
    created_at: string;
    author?: {
        name: string;
    };
}

// Mock data
const mockPosts: Post[] = [
    {
        id: '1',
        user_id: 'user1',
        title: 'Best time to plant wheat in Punjab?',
        content: 'I am planning to plant wheat this season. What is the best time to plant in Punjab region? Any tips on variety selection?',
        images: [],
        category: 'Crops',
        likes_count: 12,
        comments_count: 5,
        created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        author: {
            name: 'Rajesh Kumar',
            location: null
        },
        user_has_liked: false
    },
    {
        id: '2',
        user_id: 'user2',
        title: 'Organic pest control for tomatoes',
        content: 'Has anyone tried neem oil for controlling pests on tomato plants? Looking for organic solutions.',
        images: [],
        category: 'Pests',
        likes_count: 8,
        comments_count: 3,
        created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        author: {
            name: 'Priya Sharma',
            location: null
        },
        user_has_liked: false
    },
    {
        id: '3',
        user_id: 'user3',
        title: 'Drip irrigation setup - Need advice',
        content: 'Planning to install drip irrigation for my 5-acre farm. What are the costs involved and best brands to consider?',
        images: [],
        category: 'Equipment',
        likes_count: 15,
        comments_count: 7,
        created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        author: {
            name: 'Amit Patel',
            location: null
        },
        user_has_liked: false
    },
    {
        id: '4',
        user_id: 'user4',
        title: 'Market prices for rice - October 2024',
        content: 'What are the current market prices for basmati rice in your area? Trying to decide when to sell my harvest.',
        images: [],
        category: 'Market',
        likes_count: 20,
        comments_count: 12,
        created_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        author: {
            name: 'Suresh Reddy',
            location: null
        },
        user_has_liked: false
    }
];

const mockComments: { [postId: string]: Comment[] } = {
    '1': [
        {
            id: 'c1',
            post_id: '1',
            user_id: 'user5',
            content: 'Mid-November is ideal for Punjab. Go for PBW varieties.',
            created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
            author: { name: 'Farmer Singh' }
        }
    ]
};

export const communityService = {
    /**
     * Fetch posts with pagination and author details
     */
    async getPosts(page = 1, limit = 10): Promise<Post[]> {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 500));

        const start = (page - 1) * limit;
        const end = start + limit;

        return mockPosts.slice(start, end);
    },

    /**
     * Create a new post
     */
    async createPost(post: { title: string; content: string; images: string[]; category: string }): Promise<Post> {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 500));

        const newPost: Post = {
            id: Date.now().toString(),
            user_id: 'current_user',
            ...post,
            likes_count: 0,
            comments_count: 0,
            created_at: new Date().toISOString(),
            author: {
                name: 'You',
                location: null
            },
            user_has_liked: false
        };

        mockPosts.unshift(newPost);
        return newPost;
    },

    /**
     * Toggle like on a post
     */
    async toggleLike(postId: string, isLiked: boolean): Promise<void> {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 300));

        const post = mockPosts.find(p => p.id === postId);
        if (post) {
            if (isLiked) {
                post.likes_count = Math.max(0, post.likes_count - 1);
                post.user_has_liked = false;
            } else {
                post.likes_count += 1;
                post.user_has_liked = true;
            }
        }
    },

    /**
     * Add a comment
     */
    async addComment(postId: string, content: string): Promise<Comment> {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 500));

        const newComment: Comment = {
            id: Date.now().toString(),
            post_id: postId,
            user_id: 'current_user',
            content,
            created_at: new Date().toISOString(),
            author: { name: 'You' }
        };

        if (!mockComments[postId]) {
            mockComments[postId] = [];
        }
        mockComments[postId].push(newComment);

        const post = mockPosts.find(p => p.id === postId);
        if (post) {
            post.comments_count += 1;
        }

        return newComment;
    },

    /**
     * Get comments for a post
     */
    async getComments(postId: string): Promise<Comment[]> {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 300));

        return mockComments[postId] || [];
    }
};
