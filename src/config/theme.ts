/**
 * Colours for places that cannot read CSS variables: the social preview
 * image (rendered on the server), the web manifest, and the particle field's
 * fallback before styles load. Keep in step with the palette in
 * src/app/globals.css (:root), which is the source for everything else.
 */
export const palette = {
    ink: '#060311',
    ink3: '#0d0a24',
    paper: '#fafafa',
    mist: '#94a3b8',
    indigo: '#6366f1',
    periwinkle: '#8b9cff',
    seaglass: '#5eead4',
} as const;
