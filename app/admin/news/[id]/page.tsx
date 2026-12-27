"use client";

import React from "react";
import { useParams } from "next/navigation";
import { useAuth } from "../../../providers";
import ArticleForm from "../../../components/admin/news/ArticleForm";

export default function EditArticle() {
  const { id } = useParams<{ id: string }>();
  const { can, loading } = useAuth();
  if (loading) return null;
  if (!can("news")) return <p className="text-sm text-muted">You do not have the News permission.</p>;
  return <ArticleForm id={id} />;
}