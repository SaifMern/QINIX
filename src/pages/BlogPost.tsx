import { useParams, Link } from "react-router-dom";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import SEO from "@/components/SEO";
import { motion } from "framer-motion";
import { ArrowLeft, Clock, User, BookOpen } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import NotFound from "./NotFound";

const blogPosts: Record<string, {
  title: string;
  excerpt: string;
  author: string;
  date: string;
  readTime: string;
  category: string;
  content: string[];
}> = {
  "igaming-ad-compliance-guide-2025": {
    title: "The Complete Guide to iGaming Ad Compliance in 2025",
    excerpt: "Navigate gambling advertising regulations across the UK, Malta, Sweden, and 8 more jurisdictions.",
    author: "Sarah Johnson",
    date: "January 15, 2025",
    readTime: "12 min read",
    category: "iGaming Compliance",
    content: [
      "The iGaming advertising landscape in 2025 is more complex than ever. With regulators across multiple jurisdictions tightening rules around gambling advertising, marketing teams need a faster, better-documented review workflow to keep up.",
      "In this guide, we walk through the considerations that compliance and marketing teams typically work through for the UK (UKGC & ASA), Malta (MGA), Sweden (Spelinspektionen), and other major regulated markets including Ontario, the Netherlands, and emerging LATAM jurisdictions.",
      "Each territory has its own set of disclaimers, age-gating expectations, and responsible gambling messaging conventions. Understanding these nuances is what your reviewers do best, QINIX's job is to put the relevant policies and prior decisions in front of them at the right moment.",
      "Key topics covered include: how to structure pre-approval steps for ad creatives, platform-specific considerations on Google and Meta, affiliate marketing oversight, and how AI-assisted drafting fits into the review queue without taking decisions away from humans.",
      "Teams that move from email-and-spreadsheet review to a structured workflow consistently report faster approval cycles and a stronger audit trail, the documentation regulators actually want to see when they ask who approved what, when, and why.",
    ],
  },
  "ai-ad-copy-generator-igaming": {
    title: "How AI Is Reshaping the iGaming Ad Review Workflow",
    excerpt: "Discover how AI-assisted drafting and review tools help betting and casino marketing teams collapse approval cycles from days to minutes.",
    author: "Michael Chen",
    date: "January 8, 2025",
    readTime: "8 min read",
    category: "AI & Marketing",
    content: [
      "Artificial intelligence is changing how iGaming marketing teams move work through approval. AI-assisted drafting tools can produce ad variations in seconds and surface the considerations a reviewer should look at, dramatically shrinking the back-and-forth between marketing and compliance.",
      "Used well, these tools don't replace the reviewer. They prepare the work: pulling the relevant policies from the Knowledge Base, highlighting territory-specific considerations like disclaimers and age references, and giving the human reviewer everything they need to decide quickly.",
      "Teams report meaningful reductions in time-to-approval and a much cleaner audit trail, every comment, every change, every sign-off captured in one place rather than scattered across email and chat.",
      "The technology works by combining language models with your jurisdiction-specific Knowledge Base, so the suggestions reviewers see are grounded in your own policies rather than generic templates.",
      "As AI continues to evolve, expect the workflow to keep tightening: real-time regulatory monitoring feeding straight into the review queue, smarter triage for high-risk drafts, and richer documentation, while the final call always stays with your compliance officer.",
    ],
  },
  "ukgc-advertising-rules-breakdown": {
    title: "UKGC Advertising Rules: What Every Gambling Operator Must Know",
    excerpt: "A detailed breakdown of the UK Gambling Commission's advertising standards.",
    author: "Emily Davis",
    date: "December 20, 2024",
    readTime: "10 min read",
    category: "UK Regulation",
    content: [
      "The UK Gambling Commission (UKGC) enforces some of the strictest gambling advertising rules in the world. Understanding these regulations is essential for any operator targeting the UK market.",
      "The CAP Code and BCAP Code provide the foundation for gambling advertising standards, covering everything from TV and radio to digital and social media campaigns.",
      "Key requirements include: ads must not appeal to under-18s, must include responsible gambling messaging, must not suggest gambling can solve financial problems, and must not portray gambling as a rite of passage.",
      "The Industry Code for Socially Responsible Gambling Advertising adds additional requirements around timing restrictions, affiliate compliance, and the use of sports personalities in ads.",
      "Operators who fail to comply face sanctions including licence reviews, financial penalties, and public warnings, making compliance a business-critical priority.",
    ],
  },
  "meta-google-gambling-ad-policies": {
    title: "Meta vs Google: Comparing Gambling Ad Policies for iGaming Marketers",
    excerpt: "Platform-by-platform comparison of gambling advertising policies.",
    author: "John Smith",
    date: "December 10, 2024",
    readTime: "7 min read",
    category: "Ad Platforms",
    content: [
      "Google Ads and Meta (Facebook/Instagram) are the two largest digital advertising platforms for iGaming operators, but their gambling ad policies differ significantly.",
      "Google requires operators to be certified in each target country and limits gambling ads to approved jurisdictions. Creative restrictions include bans on certain promotional language and mandatory responsible gambling messaging.",
      "Meta's approach involves a pre-approval process where operators must submit licensing documentation. Once approved, ads are subject to geo-targeting restrictions and content guidelines specific to each market.",
      "Both platforms prohibit targeting users under the legal gambling age and require ads to include appropriate disclaimers. However, the specific requirements vary by jurisdiction and platform.",
      "Understanding these differences is crucial for running effective multi-platform campaigns while maintaining compliance across all channels.",
    ],
  },
  "responsible-gambling-messaging-ads": {
    title: "Crafting Effective Responsible Gambling Messages in Marketing Ads",
    excerpt: "Best practices for integrating responsible gambling disclaimers into ad copy.",
    author: "Lisa Moreno",
    date: "November 28, 2024",
    readTime: "6 min read",
    category: "Responsible Gambling",
    content: [
      "Responsible gambling messaging is a mandatory component of gambling advertising in virtually every regulated market. But how do you include these messages without killing your conversion rates?",
      "The key is integration rather than afterthought. The most effective responsible gambling messages are woven naturally into the ad copy rather than tacked on as a footnote.",
      "Different territories require different messaging: UK ads typically reference BeGambleAware, while other markets may reference GamStop, national helpline numbers, or specific age verification language.",
      "Best practices include placing responsible gambling messages in visible positions, using clear and concise language, and ensuring the messaging doesn't contradict the promotional content of the ad.",
      "AI-assisted drafting tools can pre-fill the right responsible gambling reference for each target jurisdiction based on your Knowledge Base, leaving your reviewer to confirm placement and tone before approval.",
    ],
  },
  "brazil-igaming-regulation-2025": {
    title: "Brazil's New iGaming Regulations: Marketing Compliance Checklist",
    excerpt: "Brazil's regulated iGaming market launched in 2025. Here's what operators need to know.",
    author: "Carlos Ribeiro",
    date: "November 15, 2024",
    readTime: "9 min read",
    category: "LATAM Regulation",
    content: [
      "Brazil officially launched its regulated iGaming market in 2025, creating one of the world's largest new gambling markets. With regulation comes strict advertising compliance requirements.",
      "The Brazilian regulatory framework (SIGAP) mandates specific disclaimers in all gambling advertisements, including references to the minimum gambling age, responsible gambling resources, and operator licensing information.",
      "Advertising restrictions include bans on using celebrities or influencers that primarily appeal to minors, timing restrictions for TV and radio ads, and mandatory inclusion of the operator's licence number.",
      "Digital advertising faces additional scrutiny, with requirements for age-gating on landing pages, geo-targeting to confirmed Brazilian users, and restrictions on promotional bonuses in advertising copy.",
      "Operators entering the Brazilian market should establish robust compliance review processes from day one to avoid regulatory action during this critical early phase of market development.",
    ],
  },
};

const BlogPost = () => {
  const { slug } = useParams<{ slug: string }>();
  const post = slug ? blogPosts[slug] : undefined;

  if (!post) {
    return <NotFound />;
  }

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt,
    author: { "@type": "Person", name: post.author },
    datePublished: new Date(post.date).toISOString().split("T")[0],
    mainEntityOfPage: `https://qinix.com/blog/${slug}`,
    publisher: {
      "@type": "Organization",
      name: "QINIX",
      url: "https://qinix.com",
    },
  };

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title={post.title}
        description={post.excerpt}
        canonical={`/blog/${slug}`}
        type="article"
        jsonLd={articleJsonLd}
      />
      <Navbar />

      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Link
              to="/blog"
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Blog
            </Link>

            <Badge variant="outline" className="mb-4">
              {post.category}
            </Badge>

            <h1 className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-4">
              {post.title}
            </h1>

            <div className="flex items-center gap-4 text-sm text-muted-foreground mb-8 pb-8 border-b border-border">
              <span className="flex items-center gap-1">
                <User className="w-4 h-4" />
                {post.author}
              </span>
              <span>{post.date}</span>
              <span className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                {post.readTime}
              </span>
            </div>

            <div className="prose prose-lg max-w-none">
              {post.content.map((paragraph, i) => (
                <p key={i} className="text-muted-foreground leading-relaxed mb-6">
                  {paragraph}
                </p>
              ))}
            </div>
          </motion.div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default BlogPost;
