// EduVibe - static mirror worker
// Author: Cavin Otieno (OumaCavin)
//
// The build is attached to this worker as static assets, so the worker only
// has to hand the request to the asset handler. The custom error page in the
// asset directory answers the paths that do not exist.

export default {
    async fetch(request, env) {
        return env.ASSETS.fetch(request);
    }
};