export function animeSchema(item) {
    return {
        title: item.name || 'Untitled',
        poster: item.image?.original || item.image?.medium || '',
        score: item.rating?.average ? item.rating.average.toFixed(1) : '8.0',
        type: item.type || 'Action',
        genreText: Array.isArray(item.genres) && item.genres.length > 0 
            ? item.genres.join(' • ') 
            : 'Action • Drama'
    };
}


