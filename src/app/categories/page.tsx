import Link from "next/link";
import { ArrowUpRight, Layers } from "lucide-react";
import { getCategories } from "@/lib/data";
import { EmptyState } from "@/components/empty-state";

export const dynamic = "force-dynamic";
export const metadata = { title: "Categories", description: "Browse TK Store categories." };

export default async function CategoriesPage() {
  const categories = await getCategories();
  return (
    <div className="page-container">
      <header className="page-heading">
        <div><span className="eyebrow">EXPLORE</span><h1>Categories</h1><p>Find apps, games and digital files by collection.</p></div>
        <div className="heading-mark"><Layers size={32} /></div>
      </header>
      {categories.length ? (
        <div className="category-grid">
          {categories.map((category) => (
            <Link href={`/category/${category.slug}`} key={category.id} className="category-card soft-card">
              <span className="category-orb" style={{ backgroundColor: category.color }}>{category.name.slice(0, 2).toUpperCase()}</span>
              <div><strong>{category.name}</strong><small>{category.description || `${category.kind} collection`}</small></div>
              <ArrowUpRight size={17} />
            </Link>
          ))}
        </div>
      ) : <EmptyState title="No categories yet" description="The owner has not created any categories." />}
    </div>
  );
}
