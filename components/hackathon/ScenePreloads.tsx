"use client";

type ScenePreloadsProps = {
  scripts: string[];
  models: string[];
  city: string;
};

export function ScenePreloads({ scripts, models, city }: ScenePreloadsProps) {
  return (
    <>
      {scripts.map((src) => (
        <link key={src} rel="modulepreload" href={src} />
      ))}
      {models.map((src) => (
        <link key={src} rel="preload" href={src} as="fetch" crossOrigin="anonymous" fetchPriority="low" />
      ))}
      <link rel="preload" href={city} as="image" crossOrigin="anonymous" fetchPriority="low" />
    </>
  );
}
