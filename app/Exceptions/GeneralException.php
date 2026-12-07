<?php

namespace App\Exceptions;

use Exception;
use Illuminate\Http\Response;

class GeneralException extends Exception
{
    protected $httpStatusMessage = "";

    public function __construct(
        protected int $httpStatusCode = 500,
        protected string $trace = "",
        protected string $description = "An error occurred.",
        protected ?string $uri = null,
        protected ?array $body = null,
        protected ?array $header = null,
    ) {
        $this->httpStatusMessage = Response::$statusTexts[$this->httpStatusCode] ?? 'Unknown Status';
    }

    public function getHttpStatusCode(): int
    {
        return $this->httpStatusCode;
    }

    public function getHttpStatusMessage(): string
    {
        return $this->httpStatusMessage;
    }

    public function getDesription(): string
    {
        return $this->description;
    }

    public function context(): array
    {
        return [
            'http_status_code' => $this->httpStatusCode,
            'http_status_message' => $this->httpStatusMessage,
            'trace' => $this->trace,
            'description' => $this->description,
            'uri' => $this->uri ?? request()->getUri(),
            'body' => $this->body ?? request()->all(),
            'header' => $this->header ?? request()->headers->all(),
        ];
    }
}
