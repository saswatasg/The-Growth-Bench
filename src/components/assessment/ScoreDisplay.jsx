import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle, XCircle, RotateCcw, Award, Download, Copy, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PASS_THRESHOLD, CONTACT_EMAIL } from '@/lib/training';
import { buildCertificateData, generateCertificateHTML } from '@/lib/certificates';

const ScoreDisplay = ({ result, attemptNumber, maxAttempts, onRetry, onFinish, certId, participantName }) => {
  const passed = result.passed;
  const canRetry = attemptNumber < maxAttempts && !passed;
  const [copied, setCopied] = React.useState(false);

  const handleDownloadCert = () => {
    if (!certId) return;
    const data = buildCertificateData({
      cert_id: certId,
      candidate_name: participantName || 'Participant',
      company_name: 'Self-enrolled',
      course_name: 'Claude Practitioner Training',
      score: result.percentage,
      completion_date: new Date().toISOString().split('T')[0],
      status: 'active',
    });
    const html = generateCertificateHTML(data);
    const fullHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Certificate — ${certId}</title><style>@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');body{margin:0;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#f5f5f5;}</style></head><body>${html}</body></html>`;
    const blob = new Blob([fullHtml], { type: 'text/html' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `certificate-${certId}.html`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const handleCopyVerifyLink = () => {
    if (!certId) return;
    const url = `https://www.thegrowthbench.com/training/claude-practitioner/verify?id=${certId}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="max-w-lg mx-auto text-center">
      <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${passed ? 'bg-success/10' : 'bg-sale/10'}`}>
        {passed ? (
          <CheckCircle className="w-10 h-10 text-success" />
        ) : (
          <XCircle className="w-10 h-10 text-sale" />
        )}
      </div>

      <h2 className={`font-display text-display-md leading-none ${passed ? 'text-success' : 'text-sale'}`}>
        {passed ? 'Passed' : 'Not Passed'}
      </h2>

      <div className="mt-6 p-8 bg-soft-cloud border border-hairline-soft">
        <p className="text-label-xs text-mute uppercase tracking-wider mb-2">Your Score</p>
        <div className="font-display text-display-lg text-ink">{result.percentage}%</div>
        <p className="text-body-sm text-mute mt-2">{result.score} out of {result.totalPossible} points</p>
        <div className="mt-4 pt-4 border-t border-hairline-soft">
          <p className="text-caption-sm text-mute">Passing threshold: {PASS_THRESHOLD}%</p>
        </div>
      </div>

      {passed && (
        <div className="mt-6 p-6 bg-success/5 border border-success">
          <Award className="w-8 h-8 text-success mx-auto mb-3" />
          <p className="text-body-md text-ink font-medium">Congratulations!</p>
          <p className="text-body-sm text-mute mt-2">
            Your certificate has been issued{certId ? ` (ID: ${certId})` : ''} and will be emailed to you shortly.
          </p>
          {certId && (
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <Button size="sm" onClick={handleDownloadCert}>
                <Download className="w-4 h-4 mr-2" /> Download Certificate
              </Button>
              <Button size="sm" variant="outline" onClick={handleCopyVerifyLink}>
                <Copy className="w-4 h-4 mr-2" /> {copied ? 'Copied!' : 'Copy Verify Link'}
              </Button>
              <Link to={`/training/claude-practitioner/verify?id=${certId}`}>
                <Button size="sm" variant="ghost">
                  <ExternalLink className="w-4 h-4 mr-2" /> View Certificate
                </Button>
              </Link>
            </div>
          )}
        </div>
      )}

      {!passed && canRetry && (
        <div className="mt-6">
          <p className="text-body-sm text-mute mb-4">
            You have {maxAttempts - attemptNumber} attempt{maxAttempts - attemptNumber > 1 ? 's' : ''} remaining.
          </p>
          <Button onClick={onRetry}>
            <RotateCcw className="w-4 h-4 mr-2" /> Try Again
          </Button>
        </div>
      )}

      {!passed && !canRetry && (
        <div className="mt-6 p-6 bg-soft-cloud border border-hairline-soft">
          <p className="text-body-md text-ink">
            You've used all {maxAttempts} attempts. Contact us to discuss next steps.
          </p>
          <a href={`mailto:${CONTACT_EMAIL}`} className="text-body-sm text-ink underline mt-2 inline-block">
            {CONTACT_EMAIL}
          </a>
        </div>
      )}

      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <Link to="/training/claude-practitioner">
          <Button variant="outline">Back to program page</Button>
        </Link>
        {!passed && canRetry && (
          <Button onClick={onRetry} variant="ghost">
            <RotateCcw className="w-4 h-4 mr-2" /> Try Again
          </Button>
        )}
      </div>
    </div>
  );
};

export default ScoreDisplay;
