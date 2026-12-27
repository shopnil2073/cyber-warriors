"use client";

import React from "react";
import { useAuth } from "../../../providers";
import ArticleForm from "../../../components/admin/news/ArticleForm";

export default function NewArticle() {
  const { can, loading } = useAuth();
  if (loading) return null;
  if (!can("news")) return <p className="text-sm text-muted">You do not have the News permission.</p>;
  return <ArticleForm />;
}