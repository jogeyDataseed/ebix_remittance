import { Injectable, Inject } from '@nestjs/common';
import { User } from '../../models/user.model';
import { TracerService } from '../../../shared/services/tracer/tracer.service';
import { RequestStorageService } from '../../../shared/services/request-storage/request-storage.service';

@Injectable()
export class UserDetailsService {
  constructor(
    @Inject('USER_REPOSITORY')
    private readonly userRepository: typeof User,
    private readonly tracerService: TracerService,
    private readonly requestStorage: RequestStorageService,
  ) {}

  async findOne(params: object): Promise<User> {
    const span = this.tracerService.traceDBOperations(
      this.requestStorage.get('active-span'),
      'findOne',
      User.tableName,
    );
    try {
      const result = await this.userRepository.findOne(params);
      this.tracerService.finishSpanWithResult(span, 200, null);
      return result;
    } catch (err) {
      // Log the error before throwing
      console.error('Error in UserDetailsService.findAll:', err);
      this.tracerService.finishSpanWithResult(span, null, true);
      throw err;
    }
  }
}
