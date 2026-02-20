import { useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import BottomNav from "@/components/BottomNav";
import { Search, BookOpen, Sprout, Bug, Droplets, TrendingUp, Award, ChevronRight } from "lucide-react";
import { motion } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";

interface Article {
  title: string;
  description: string;
  readTime: string;
  category: string;
  content?: string;
}

interface Category {
  name: string;
  icon: any;
  color: string;
  articles: Article[];
}

const KnowledgeBase = () => {
  const { t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);

  const categories: Category[] = [
    {
      name: "Crop Management",
      icon: Sprout,
      color: "text-green-500 bg-green-500/10",
      articles: [
        {
          title: "Best Practices for Rice Cultivation",
          description: "Complete guide to growing healthy rice crops with optimal yield",
          readTime: "8 min read",
          category: "Crop Management",
          content: "Rice cultivation requires careful water management and nutrient control. 1. Field Preparation: Level the land and ensure good drainage. 2. Sowing: Use high-quality certified seeds. 3. Water Management: Maintain 2-5cm depth during vegetative stages. 4. Harvest: Drain the field 10 days before harvest."
        },
        {
          title: "Wheat Farming: Seed to Harvest",
          description: "Step-by-step guide for successful wheat cultivation",
          readTime: "10 min read",
          category: "Crop Management",
          content: "Wheat is a major cereal crop. Key steps: 1. Climate: Cool weather during vegetative growth and warm weather during ripening. 2. Soil: Well-drained loamy soil is best. 3. Fertilizers: Apply Nitrogen and Phosphorus based on soil test. 4. Irrigation: Critical stages include Crown Root Initiation (CRI) and Flowering."
        },
        {
          title: "Organic Vegetable Farming",
          description: "Sustainable methods for growing chemical-free vegetables",
          readTime: "12 min read",
          category: "Crop Management",
          content: "Organic farming avoids synthetic chemicals. Principles: 1. Soil Health: Use compost, manure, and cover crops. 2. Biodiversity: Practice multi-cropping. 3. Natural Protection: Use neem oil or garlic spray for pests. 4. Certification: Maintain detailed records for organic standards."
        },
      ],
    },
    {
      name: "Pest & Disease Control",
      icon: Bug,
      color: "text-red-500 bg-red-500/10",
      articles: [
        {
          title: "Identifying Common Crop Diseases",
          description: "Visual guide to recognizing and treating plant diseases",
          readTime: "6 min read",
          category: "Pest & Disease",
          content: "Recognizing diseases early is vital. 1. Blights: Sudden browning of leaves. 2. Mildew: White powdery spots. 3. Rusts: Orange/brown pustules. 4. Wilts: Drooping despite enough water. Treatment: Remove infected parts and apply organic fungicides."
        },
        {
          title: "Integrated Pest Management (IPM)",
          description: "Eco-friendly strategies for controlling agricultural pests",
          readTime: "9 min read",
          category: "Pest & Disease",
          content: "IPM combines multiple strategies. Steps: 1. Monitoring: Regular scouting for pests. 2. Prevention: Use resistant varieties. 3. Control: Starting with biological (beneficial insects) then mechanical, and only as a last resort, targeted chemicals."
        },
        {
          title: "Natural Pesticide Recipes",
          description: "Homemade organic solutions for pest control",
          readTime: "5 min read",
          category: "Pest & Disease",
          content: "Simple recipes: 1. Neem Spray: 5ml neem oil + 1L water + drops of soap. 2. Chilli-Garlic: Boil chillies and garlic, strain, and spray. 3. Ginger Spray: Effective for many caterpillars. 4. Soap Spray: Best for aphids and mites."
        },
      ],
    },
    {
      name: "Irrigation Techniques",
      icon: Droplets,
      color: "text-blue-500 bg-blue-500/10",
      articles: [
        {
          title: "Drip Irrigation Systems",
          description: "Water-efficient irrigation for maximum crop yield",
          readTime: "7 min read",
          category: "Irrigation",
          content: "Drip irrigation delivers water directly to roots. Benefits: 1. Precision: Minimal evaporation. 2. Efficiency: Saves up to 60% water. 3. Fertilizer saving: Can be delivered through water (fertigation). Maintenance: Regular filter cleaning is essential."
        },
        {
          title: "Rainwater Harvesting Methods",
          description: "Collect and store rainwater for agricultural use",
          readTime: "8 min read",
          category: "Irrigation",
          content: "Every drop counts. Methods: 1. Surface Runoff: Collect in ponds or tanks. 2. Rooftop: Channel rain from farm buildings. 3. Groundwater Recharge: Redirect water to wells. Use harvested water during dry spells for high-value crops."
        },
        {
          title: "Smart Irrigation Scheduling",
          description: "Optimize water usage based on crop needs and weather",
          readTime: "6 min read",
          category: "Irrigation",
          content: "Scheduling prevents over/under watering. Factors: 1. Soil Moisture: Check using sensors or 'feel' method. 2. Weather: Avoid watering before rain. 3. Crop Stage: Many crops need more water during flowering. Use the AgriBuddy app to stay updated."
        },
      ],
    },
    {
      name: "Soil Health",
      icon: TrendingUp,
      color: "text-amber-500 bg-amber-500/10",
      articles: [
        {
          title: "Soil Testing and Analysis",
          description: "Understanding your soil composition for better yields",
          readTime: "10 min read",
          category: "Soil Health",
          content: "Knowledge starts with soil. Process: 1. Sampling: Take samples from multiple spots. 2. Testing: Send to local labs for NPK and pH levels. 3. Interpretation: Adjust fertilizer application based on results. Test every 2 years."
        },
        {
          title: "Composting Techniques",
          description: "Turn organic waste into nutrient-rich fertilizer",
          readTime: "7 min read",
          category: "Soil Health",
          content: "Black gold for your farm. Steps: 1. Browns: Dry leaves, straw for carbon. 2. Greens: Fresh grass, vegetable scraps for nitrogen. 3. Moisture: Keep it damp like a sponge. 4. Air: Turn the pile weekly for oxygen. Ready in 3-6 months."
        },
        {
          title: "Crop Rotation Benefits",
          description: "Improve soil fertility through strategic crop planning",
          readTime: "8 min read",
          category: "Soil Health",
          content: "Don't plant the same thing twice. Plan: 1. Legumes: Add nitrogen to soil. 2. Root crops: Loosen soil at depth. 3. Leafy greens: High nitrogen consumers. 4. Grains: Restore soil structure. This breaks pest cycles naturally."
        },
      ],
    },
  ];

  const featuredArticles = [
    {
      title: "Monsoon Farming Guide 2024",
      description: "Essential tips for maximizing yields during rainy season",
      badge: "Seasonal",
      icon: "🌧️",
      content: "Monsoon 2024 brings unique opportunities. Focus on: 1. Drainage: Ensure excess water doesn't drown roots. 2. Pest Alert: Watch for fungal diseases in high humidity. 3. Fertilization: Apply between rain spells to prevent runoff. 4. Seed Variety: Use varieties resistant to water-logging."
    },
    {
      title: "Government Subsidy Programs",
      description: "Complete list of agricultural schemes and how to apply",
      badge: "Important",
      icon: "🏛️",
      content: "Latest schemes available: 1. PM-KISAN: Direct income support. 2. PMFBY: Crop insurance scheme. 3. Micro Irrigation Fund: Subsidies for drip/sprinkler sets. 4. Agri-Infrastructure Fund: Loans for post-harvest facilities. Apply through local CSC centers."
    },
  ];

  const faqs = [
    {
      question: "When is the best time to plant tomatoes?",
      answer: "Tomatoes should be planted after the last frost date in your area, typically in early spring. Soil temperature should be at least 60°F (15°C). In most regions, this means planting between March and May.",
    },
    {
      question: "How do I improve soil fertility naturally?",
      answer: "Use organic compost, practice crop rotation, grow cover crops (like legumes), add organic mulch, and avoid over-tilling. Regular soil testing helps track improvements.",
    },
    {
      question: "What is the ideal pH for most crops?",
      answer: "Most crops prefer slightly acidic to neutral soil with pH 6.0-7.0. However, some crops like blueberries prefer acidic soil (4.5-5.5), while others like asparagus prefer slightly alkaline (7.0-7.5).",
    },
    {
      question: "How can I conserve water while farming?",
      answer: "Use drip irrigation, mulch around plants, collect rainwater, irrigate early morning or evening, choose drought-resistant varieties, and monitor soil moisture regularly.",
    },
  ];

  // Filtering logic
  const filteredCategories = categories.map(cat => ({
    ...cat,
    articles: cat.articles.filter(art =>
      art.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      art.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      art.content?.toLowerCase().includes(searchQuery.toLowerCase())
    )
  })).filter(cat => cat.articles.length > 0);

  const filteredFeatured = featuredArticles.filter(art =>
    art.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    art.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    art.content?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex min-h-screen flex-col bg-background pb-20">
      {/* Header */}
      <header className="border-b bg-card px-6 py-4">
        <h1 className="text-2xl font-bold text-foreground mb-1">{t("knowledgeBase")}</h1>
        <p className="text-sm text-muted-foreground">Learn and grow with expert farming knowledge</p>
      </header>

      {/* Search Bar */}
      <div className="border-b bg-card px-6 py-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search articles, tips, guides..."
            className="pl-10"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
        {/* Detail View Overlay */}
        {selectedArticle && (
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            className="fixed inset-0 z-50 bg-background p-6 overflow-y-auto"
          >
            <div className="max-w-2xl mx-auto space-y-6">
              <button
                onClick={() => setSelectedArticle(null)}
                className="flex items-center gap-2 text-primary font-medium"
              >
                ← Back to Knowledge Base
              </button>

              <div className="space-y-4">
                <Badge>{selectedArticle.category || "Featured"}</Badge>
                <h2 className="text-3xl font-bold">{selectedArticle.title}</h2>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">⏱️ {selectedArticle.readTime || '5 min read'}</span>
                  <span className="flex items-center gap-1">🏷️ Education</span>
                </div>
              </div>

              <div className="prose prose-sm dark:prose-invert max-w-none">
                <p className="text-lg text-muted-foreground leading-relaxed">
                  {selectedArticle.description}
                </p>
                <div className="h-px bg-border my-6" />
                <p className="text-foreground leading-relaxed whitespace-pre-wrap">
                  {selectedArticle.content || "Full article content coming soon..."}
                </p>
              </div>

              <Card className="p-6 bg-primary/5 border-primary/20 mt-12">
                <h3 className="font-semibold mb-2">Was this helpful?</h3>
                <div className="flex gap-4">
                  <Button variant="outline" size="sm" className="bg-background">Yes, very helpful</Button>
                  <Button variant="outline" size="sm" className="bg-background">Needs more detail</Button>
                </div>
              </Card>
            </div>
          </motion.div>
        )}

        {/* Featured Content */}
        {filteredFeatured.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Award className="h-5 w-5 text-primary" />
              Featured Content
            </h2>
            <div className="space-y-3">
              {filteredFeatured.map((article: any, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card
                    className="p-4 bg-gradient-to-r from-primary/5 to-transparent border-l-4 border-l-primary cursor-pointer active:scale-95 transition-transform"
                    onClick={() => setSelectedArticle({ ...article, category: article.badge })}
                  >
                    <div className="flex items-start gap-3">
                      <div className="text-3xl">{article.icon}</div>
                      <div className="flex-1">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <h3 className="font-semibold">{article.title}</h3>
                          <Badge variant="secondary" className="text-xs">
                            {article.badge}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{article.description}</p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* Categories */}
        {filteredCategories.length > 0 ? (
          <div>
            <h2 className="text-lg font-semibold mb-4">Browse by Category</h2>
            <div className="space-y-4">
              {filteredCategories.map((category, categoryIndex) => (
                <motion.div
                  key={categoryIndex}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 + categoryIndex * 0.1 }}
                >
                  <Card className="overflow-hidden">
                    <div className={`flex items-center gap-3 p-4 ${category.color}`}>
                      <category.icon className="h-6 w-6" />
                      <h3 className="font-semibold text-lg">{category.name}</h3>
                      <Badge variant="secondary" className="ml-auto">
                        {category.articles.length}
                      </Badge>
                    </div>
                    <div className="divide-y">
                      {category.articles.map((article, articleIndex) => (
                        <button
                          key={articleIndex}
                          onClick={() => setSelectedArticle(article)}
                          className="w-full p-4 text-left hover:bg-muted/50 transition-colors flex items-start gap-3"
                        >
                          <BookOpen className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-sm mb-1">{article.title}</h4>
                            <p className="text-xs text-muted-foreground mb-2 line-clamp-2">
                              {article.description}
                            </p>
                            <span className="text-xs text-muted-foreground">{article.readTime}</span>
                          </div>
                          <ChevronRight className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                        </button>
                      ))}
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        ) : searchQuery && (
          <div className="text-center py-12">
            <Search className="h-12 w-12 text-muted-foreground mx-auto mb-4 opacity-20" />
            <p className="text-muted-foreground">No articles found for "{searchQuery}"</p>
          </div>
        )}

        {/* FAQs */}
        {!searchQuery && (
          <div>
            <h2 className="text-lg font-semibold mb-4">Frequently Asked Questions</h2>
            <Card className="overflow-hidden">
              <Accordion type="single" collapsible className="w-full">
                {faqs.map((faq, index) => (
                  <AccordionItem key={index} value={`item-${index}`}>
                    <AccordionTrigger className="px-4 text-left">
                      {faq.question}
                    </AccordionTrigger>
                    <AccordionContent className="px-4 pb-4 text-sm text-muted-foreground">
                      {faq.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </Card>
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
};

export default KnowledgeBase;
