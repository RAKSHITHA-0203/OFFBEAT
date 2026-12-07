const DEFAULT_ML_HEALTH_URL = 'http://127.0.0.1:5001/health';

const resolveHealthUrl = (configuredUrl) => {
  try {
    const url = new URL(configuredUrl);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
      return null;
    }

    if (!url.pathname.endsWith('/health')) {
      url.pathname = `${url.pathname.replace(/\/$/, '')}/health`;
    }

    const requestUrl = url.toString();
    url.search = '';
    url.hash = '';
    return {
      requestUrl,
      displayUrl: url.toString(),
    };
  } catch (error) {
    return null;
  }
};

const checkMlService = async (healthUrl) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);

  try {
    if (typeof fetch !== 'function') {
      return {
        online: false,
        reason: 'fetch_unavailable',
      };
    }

    const response = await fetch(healthUrl, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      return {
        online: false,
        reason: `http_${response.status}`,
      };
    }

    const payload = await response.json().catch(() => ({}));
    return {
      online: true,
      reason: 'ok',
      payload,
    };
  } catch (error) {
    const isAbort = error?.name === 'AbortError';
    return {
      online: false,
      reason: isAbort ? 'timeout' : (error?.code || 'unreachable'),
    };
  } finally {
    clearTimeout(timeout);
  }
};

exports.getMlHealth = async (req, res) => {
  try {
    const configuredUrl = process.env.ML_API_HEALTH_URL || process.env.ML_API_URL || DEFAULT_ML_HEALTH_URL;
    const resolvedUrl = resolveHealthUrl(String(configuredUrl));
    if (!resolvedUrl) {
      return res.status(200).json({
        success: true,
        mode: 'fallback',
        online: false,
        checked_url: null,
        checked_at: new Date().toISOString(),
        reason: 'invalid_health_url',
        details: null,
      });
    }

    const status = await checkMlService(resolvedUrl.requestUrl);

    return res.status(200).json({
      success: true,
      mode: status.online ? 'online' : 'fallback',
      online: status.online,
      checked_url: resolvedUrl.displayUrl,
      checked_at: new Date().toISOString(),
      reason: status.reason,
      details: status.payload || null,
    });
  } catch (error) {
    console.error('ML health check failed:', error);
    return res.status(200).json({
      success: true,
      mode: 'fallback',
      online: false,
      checked_at: new Date().toISOString(),
      reason: 'health_check_failed',
      details: null,
    });
  }
};
