import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { ArgumentsHost } from '@nestjs/common';
import { HttpExceptionFilter } from './http-exception.filter.js';

describe('HttpExceptionFilter', () => {
  it('should be defined', () => {
    expect(new HttpExceptionFilter()).toBeDefined();
  });

  it('formats a not-found exception', () => {
    const json = vi.fn();
    const status = vi.fn(() => ({ json }));
    const request = { headers: { 'x-request-id': 'request-123' }, url: '/api/v1/missing' };
    const host = {
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => ({ status }),
      }),
    } as unknown as ArgumentsHost;

    new HttpExceptionFilter().catch(new NotFoundException('Missing'), host);

    expect(status).toHaveBeenCalledWith(404);
    expect(json).toHaveBeenCalledWith({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'Missing',
        details: undefined,
        requestId: 'request-123',
      },
    });
  });

  it('formats validation message arrays as details', () => {
    const json = vi.fn();
    const status = vi.fn(() => ({ json }));
    const host = {
      switchToHttp: () => ({
        getRequest: () => ({ headers: {}, url: '/api/v1/users' }),
        getResponse: () => ({ status }),
      }),
    } as unknown as ArgumentsHost;

    new HttpExceptionFilter().catch(
      new BadRequestException(['email: invalid', 'name: required']),
      host,
    );

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      success: false,
      error: {
        code: 'BAD_REQUEST',
        message: 'email: invalid; name: required',
        details: [
          { message: 'email: invalid' },
          { message: 'name: required' },
        ],
        requestId: undefined,
      },
    });
  });
});
