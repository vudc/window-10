export const asset = (path: string) => (path.startsWith('/') ? `${process.env.assetPath ?? ''}${path}` : path)
