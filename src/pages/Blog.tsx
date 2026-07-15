import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import SEO from "@/components/SEO";
import { motion } from "framer-motion";
import { BookOpen, Clock, ArrowRight, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";

const blogPosts = [
  {
    slug: "igaming-ad-compliance-guide-2025",
    title: "The Complete Guide to iGaming Ad Compliance in 2025",
    excerpt:
      "Navigate gambling advertising regulations across the UK, Malta, Sweden, and 8 more jurisdictions. Learn which disclaimers, age-gates, and responsible gambling warnings are mandatory for each market.",
    author: "Sarah Johnson",
    date: "January 15, 2025",
    readTime: "12 min read",
    category: "iGaming Compliance",
    image: "bg-gradient-to-br from-accent/20 to-primary/20",
  },
  {
    slug: "ai-ad-copy-generator-igaming",
    title: "How AI Is Reshaping the iGaming Ad Review Workflow",
    excerpt:
      "Discover how AI-assisted drafting and review tools help betting and casino marketing teams collapse approval cycles from days to minutes, while keeping every decision documented.",
    author: "Michael Chen",
    date: "January 8, 2025",
    readTime: "8 min read",
    category: "AI & Marketing",
    image: "bg-gradient-to-br from-success/20 to-accent/20",
  },
  {
    slug: "ukgc-advertising-rules-breakdown",
    title: "UKGC Advertising Rules: What Every Gambling Operator Must Know",
    excerpt:
      "A detailed breakdown of the UK Gambling Commission's advertising standards, from the CAP Code and BCAP Code to the Industry Code for Socially Responsible Gambling Advertising.",
    author: "Emily Davis",
    date: "December 20, 2024",
    readTime: "10 min read",
    category: "UK Regulation",
    image: "bg-gradient-to-br from-warning/20 to-accent/20",
  },
  {
    slug: "meta-google-gambling-ad-policies",
    title: "Meta vs Google: Comparing Gambling Ad Policies for iGaming Marketers",
    excerpt:
      "Platform-by-platform comparison of gambling advertising policies on Google Ads and Meta. Understand pre-approval requirements, geo-targeting rules, and creative restrictions.",
    author: "John Smith",
    date: "December 10, 2024",
    readTime: "7 min read",
    category: "Ad Platforms",
    image: "bg-gradient-to-br from-primary/20 to-accent/20",
  },
  {
    slug: "responsible-gambling-messaging-ads",
    title: "Crafting Effective Responsible Gambling Messages in Marketing Ads",
    excerpt:
      "Best practices for integrating responsible gambling disclaimers into your ad copy without killing conversions. Territory-specific requirements for BeGambleAware, GamStop, and more.",
    author: "Lisa Moreno",
    date: "November 28, 2024",
    readTime: "6 min read",
    category: "Responsible Gambling",
    image: "bg-gradient-to-br from-accent/20 to-success/20",
  },
  {
    slug: "brazil-igaming-regulation-2025",
    title: "Brazil's New iGaming Regulations: Marketing Compliance Checklist",
    excerpt:
      "Brazil's regulated iGaming market launched in 2025. Here's what operators need to know about advertising rules, mandatory disclaimers, and SIGAP compliance requirements.",
    author: "Carlos Ribeiro",
    date: "November 15, 2024",
    readTime: "9 min read",
    category: "LATAM Regulation",
    image: "bg-gradient-to-br from-success/20 to-primary/20",
  },
];

const Blog = () => {
  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "iGaming Ad Review & Compliance Blog",
    url: "https://qinix.com/blog",
    description:
      "Articles on iGaming ad review workflows, audit-ready compliance documentation, and AI-assisted drafting.",
    hasPart: blogPosts.map((p) => ({
      "@type": "BlogPosting",
      headline: p.title,
      url: `https://qinix.com/blog/${p.slug}`,
      author: { "@type": "Person", name: p.author },
      datePublished: new Date(p.date).toISOString().split("T")[0],
    })),
  };

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="iGaming Ad Review & Compliance Blog"
        description="Articles on iGaming ad review workflows, audit-ready compliance documentation, regulator updates, and AI-assisted drafting for betting & casino marketing teams."
        canonical="/blog"
        jsonLd={collectionJsonLd}
      />
      <Navbar />

      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center max-w-3xl mx-auto mb-16"
          >
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent/10 border border-accent/20 mb-6">
              <BookOpen className="w-4 h-4 text-accent" />
              <span className="text-sm font-medium text-accent">
                iGaming Marketing Blog
              </span>
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-foreground mb-6">
              Ad Review Workflow{" "}
              <span className="text-accent">Insights & Guides</span>
            </h1>
            <p className="text-lg text-muted-foreground">
              Practical resources on streamlining ad approvals, building
              audit-ready review processes, and helping iGaming marketing
              teams ship faster without losing the paper trail.
            </p>
          </motion.div>

          {/* Blog Grid */}
          <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            {blogPosts.map((post, index) => (
              <motion.article
                key={post.slug}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="group rounded-xl bg-card border border-border hover:border-accent/30 hover:shadow-lg transition-all overflow-hidden"
              >
                <div
                  className={`h-48 ${post.image} flex items-center justify-center`}
                >
                  <BookOpen className="w-12 h-12 text-accent/50" />
                </div>
                <div className="p-6">
                  <Badge variant="outline" className="mb-3">
                    {post.category}
                  </Badge>
                  <h2 className="font-display text-xl font-semibold text-foreground mb-2 group-hover:text-accent transition-colors">
                    {post.title}
                  </h2>
                  <p className="text-muted-foreground mb-4 line-clamp-2">
                    {post.excerpt}
                  </p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <User className="w-4 h-4" />
                        {post.author}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {post.readTime}
                      </span>
                    </div>
                    <Link
                      to={`/blog/${post.slug}`}
                      className="text-accent hover:underline text-sm font-medium flex items-center gap-1"
                    >
                      Read more
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Blog;
